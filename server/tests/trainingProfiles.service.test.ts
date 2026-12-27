import { db } from "../src/db/database";
import * as trainingProfilesService from "../src/modules/trainingProfiles/trainingProfiles.service";
import type { TrainingProfile } from "../src/modules/trainingProfiles/trainingProfiles.validation";
import { mockClient } from "./database.fixtures";

const userId = "d44b9038-7685-40c5-bb65-c075584c83ac";
const profile: TrainingProfile = {
  goal: "strength",
  experienceLevel: "beginner",
  daysPerWeek: 3,
  sessionMinutes: 45,
  location: "home",
  equipmentIds: ["6ce85d13-eec0-4aa3-9b8f-905fa1fcd8fb"],
  priorityMuscleIds: ["110e8400-e29b-41d4-a716-446655440000"],
  dislikedExerciseIds: ["b18cfd54-c056-4c53-b5c0-4e7890f7521d"],
  limitations: "",
};

describe("trainingProfilesService.save", () => {
  const query = jest.fn();
  const client = mockClient(query);

  beforeEach(() => {
    query.mockReset();
    jest.spyOn(db, "query").mockRejectedValue(new Error("Unexpected query outside transaction"));
    jest.spyOn(db, "withTransaction").mockImplementation((run) => run(client));
  });
  afterEach(() => jest.restoreAllMocks());

  test("uses the transaction client for every statement including the final read", async () => {
    const saved = { ...profile, updatedAt: "2026-01-01T00:00:00.000Z" };
    query.mockImplementation(async (sql: string, [ids]: [string | string[]]) => {
      if (sql.includes("FROM user_training_profiles p")) return { rows: [saved] };
      if (sql.includes("FOR UPDATE")) return { rows: [{ id: userId }] };
      if (sql.includes("FOR KEY SHARE") && Array.isArray(ids)) return { rows: ids.map((id) => ({ id })) };
      return { rows: [] };
    });

    await expect(trainingProfilesService.save(userId, profile)).resolves.toEqual(saved);
    expect(db.withTransaction).toHaveBeenCalledTimes(1);
    expect(db.query).not.toHaveBeenCalled();
    expect(query).toHaveBeenCalledTimes(12);
    expect(query).toHaveBeenNthCalledWith(1, expect.stringContaining("FOR UPDATE"), [userId]);
    expect(query).toHaveBeenLastCalledWith(expect.stringContaining("FROM user_training_profiles p"), [userId]);
  });

  test("rejects a missing equipment ID before writing the profile", async () => {
    query.mockResolvedValueOnce({ rows: [{ id: userId }] }).mockResolvedValueOnce({ rows: [] });

    await expect(trainingProfilesService.save(userId, profile)).rejects.toMatchObject({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid equipments selection",
    });
    expect(query).toHaveBeenCalledTimes(2);
    expect(query).toHaveBeenLastCalledWith(expect.stringContaining("FROM equipments"), [profile.equipmentIds]);
    expect(db.query).not.toHaveBeenCalled();
  });
});

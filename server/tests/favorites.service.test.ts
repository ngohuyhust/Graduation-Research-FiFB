import { db } from "../src/db/database";
import * as exerciseRepository from "../src/modules/exercises/exercises.repository";
import * as repository from "../src/modules/favorites/favorites.repository";
import * as service from "../src/modules/favorites/favorites.service";
import { mockClient } from "./database.fixtures";

describe("favorites service", () => {
  afterEach(() => jest.restoreAllMocks());

  test("add favorite is idempotent when repository returns existing favorite", async () => {
    const client = mockClient();
    jest.spyOn(db, "withTransaction").mockImplementation((run) => run(client));
    jest.spyOn(exerciseRepository, "ensureActive").mockResolvedValue(true);
    jest.spyOn(repository, "add").mockResolvedValue({
      user_id: "user-id",
      exercise_id: "exercise-id",
    });

    await expect(service.addFavorite("user-id", "exercise-id")).resolves.toEqual({
      favorite: {
        user_id: "user-id",
        exercise_id: "exercise-id",
      },
    });
    expect(exerciseRepository.ensureActive).toHaveBeenCalledWith(client, "exercise-id");
    expect(repository.add).toHaveBeenCalledWith(client, "user-id", "exercise-id");
  });
});

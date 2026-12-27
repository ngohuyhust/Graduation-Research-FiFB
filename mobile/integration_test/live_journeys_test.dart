import 'package:fifb/app.dart';
import 'package:fifb/main.dart' as app;
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('live User workout and Admin moderation', (tester) async {
    app.main();
    Future<void> waitFor(Finder target) async {
      final until = DateTime.now().add(const Duration(seconds: 25));
      while (target.evaluate().isEmpty && DateTime.now().isBefore(until)) {
        await tester.pump(const Duration(milliseconds: 100));
      }
      expect(
        target,
        findsWidgets,
        reason:
            'Visible text: ${tester.widgetList<Text>(find.byType(Text)).map((text) => text.data).whereType<String>().join(" | ")}',
      );
    }

    Future<void> tap(Finder target) async {
      await waitFor(target);
      await tester.ensureVisible(target.first);
      await tester.pumpAndSettle();
      await tester.tap(target.first);
      await tester.pumpAndSettle();
    }

    Future<void> label(String text) => tap(find.text(text));
    Future<void> enter(String name, String value) async {
      final field = find.widgetWithText(TextFormField, name);
      await waitFor(field);
      await tester.ensureVisible(field);
      await tester.enterText(field, value);
      await tester.pump();
    }

    Future<void> login(String role) async {
      await enter('Email', 'e2e-$role@example.test');
      await enter('Password', 'integration-password');
      await tap(find.widgetWithText(FilledButton, 'Sign in'));
    }

    Future<void> choose(String key, String value) async {
      await tap(find.byKey(ValueKey(key)));
      await tap(find.text(value).last);
    }

    await login('user');
    await label('Your training profile');
    await choose('Goal', 'Get stronger');
    await choose('Experience', 'Beginner');
    await choose('Days per week', '2');
    await enter('Minutes per session (15–180)', '60');
    await label('Continue');
    await choose('Training location', 'Gym');
    final auth = tester.widget<FiFBApp>(find.byType(FiFBApp)).auth.repository;
    final gear = await auth.api.send('GET', '/exercise-taxonomy/equipments');
    for (final item in gear['items']) {
      await tap(find.widgetWithText(FilterChip, item['name']));
    }
    await label('Continue');
    await label('Save profile');
    await label('Workout');
    await label('Suggest a plan');
    await waitFor(
      find.textContaining('Matches the movement', findRichText: true),
    );
    await tester.scrollUntilVisible(
      find.text('Save plan'),
      350,
      scrollable: find
          .descendant(
            of: find.byType(ListView),
            matching: find.byType(Scrollable),
          )
          .first,
    );
    await label('Save plan');
    await waitFor(find.text('Edit plan'));
    final plans = await auth.authorized('GET', '/workout-plans');
    final plan = plans['items'].single;
    // Make the saved plan runnable on any weekday the test executes.
    await auth.authorized(
      'PATCH',
      '/workout-plans/${plan['id']}',
      body: {
        'schedule': [
          {'weekday': DateTime.now().weekday, 'dayNumber': 1},
        ],
      },
    );
    await label('Home');
    Future<void> start() async {
      await label("${plan['title']} · Day 1");
      await label('Start workout');
      await waitFor(find.text('Workout in progress'));
    }

    await start();
    await label('Log set');
    await enter('Reps', '12');
    await enter('Weight (kg)', '20');
    await label('Save set');
    await waitFor(find.textContaining('12 reps'));
    await label('Pause workout');
    await waitFor(find.text('Workout paused'));
    await tester.pageBack();
    await tester.pumpAndSettle();
    await label('Workout');
    await label('Reopen last workout');
    await waitFor(find.text('Workout paused'));
    expect(find.textContaining('Set 1 · 12 reps'), findsOneWidget);
    await label('Resume workout');
    await label('Finish workout');
    await label('Confirm');
    await label('Rate exercise');
    await label('right');
    await label('easy');
    await label('Save feedback');
    await tester.pageBack();
    await tester.pumpAndSettle();
    await label('Home');
    await start();
    await label('Next target');
    await waitFor(find.textContaining('20.5 kg'));
    await label('Apply change');
    await tester.pageBack();
    await tester.pumpAndSettle();
    await label('Profile');
    await label('Sign out');

    await login('admin');
    await label('Pending exercises');
    await label('Week 16 pending exercise');
    await label('Approve');
    await label('Confirm');
    await waitFor(find.text('No records found.'));
    await label('Audit');
    await waitFor(find.text('exercise.active'));
    await label('Users');
    await label('e2e-user@example.test');
    await label('Lock');
    await label('Confirm');
    await waitFor(find.textContaining('user · locked'));
    await label('Activate');
    await label('Confirm');
    await waitFor(find.textContaining('user · active'));
  });
}

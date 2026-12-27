import 'dart:convert';
import 'package:fifb/app.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers.dart';

void main() {
  responsiveTestWidgets(
    'Admin manages accounts, reads audit, moderates exercises and maintains taxonomy',
    (tester) async {
      var status = 'active', exercisePending = true;
      String? muscle;
      final actions = <String>[];
      final auth = createAuth((req) async {
        final path = req.url.path.replaceFirst('/api/v1', '');
        if (path.endsWith('/login')) return ok(tokenData());
        if (path == '/auth/me') return ok(userData('admin'));
        expect(req.headers['Authorization'], 'Bearer access-1');
        if (req.method == 'PATCH' && path == '/admin/users/member/status') {
          status = jsonDecode(req.body)['status'];
          actions.add('user.$status');
          return ok({});
        }
        if (req.method == 'PATCH' && path == '/admin/exercises/ex/review') {
          expect(jsonDecode(req.body), {
            'status': 'rejected',
            'rejectionReason': 'Missing instructions',
          });
          exercisePending = false;
          actions.add('exercise.rejected');
          return ok({});
        }
        if (path.startsWith('/exercise-taxonomy/bodyParts')) {
          if (req.method == 'POST' || req.method == 'PATCH') {
            muscle = jsonDecode(req.body)['name'];
          }
          if (req.method == 'DELETE') muscle = null;
          return ok({
            'items': [
              if (muscle != null) {'id': 'x', 'name': muscle},
            ],
          });
        }
        if (path == '/admin/recommendation-templates') {
          return ok({'ruleVersion': '1', 'items': []});
        }
        final other = {
          'id': 'other',
          'email': 'other@example.org',
          'role': 'user',
          'status': 'active',
        };
        final rows = switch (path) {
          '/admin/users' => [
            if (status == 'locked') other,
            {
              'id': 'member',
              'email': 'test@example.org',
              'role': 'user',
              'status': status,
            },
            if (status != 'locked') other,
          ],
          '/admin/exercises' => [
            if (exercisePending)
              {
                'id': 'ex',
                'name': 'Squat',
                'status': 'pending',
                'instructions': ['Inspect form'],
              },
          ],
          '/admin/audit-logs' => [
            for (final a in actions)
              {'action': a, 'actor_email': 'admin@example.org'},
          ],
          _ => throw StateError(path),
        };
        return ok({'items': rows, 'totalPages': 1, 'total': rows.length});
      });
      await auth.login('admin@example.org', 'password123');
      await tester.pumpWidget(FiFBApp(auth: auth));
      await tester.pumpAndSettle();
      Future<void> tap(Finder f) async {
        await tester.ensureVisible(f.last);
        await tester.tap(f.last);
        await tester.pumpAndSettle();
      }

      Future<void> label(String s) => tap(find.text(s));
      await label('Accounts');
      await label('test@example.org');
      for (final action in ['Lock', 'Activate', 'Disable']) {
        await label(action);
        await label('Confirm');
      }
      await label('Audit');
      expect(find.text('user.disabled'), findsOneWidget);
      await label('Review');
      await label('Squat');
      await label('Reject');
      expect(
        tester
            .widget<FilledButton>(find.widgetWithText(FilledButton, 'Confirm'))
            .onPressed,
        isNull,
      );
      await tester.enterText(find.byType(TextField), 'Missing instructions');
      await tester.pump();
      await label('Confirm');
      expect(find.text('Squat'), findsNothing);
      await label('Exercise taxonomy');
      await label('Add item');
      await tester.enterText(find.byType(TextFormField), 'Legs');
      await tester.pump();
      await label('Save');
      await tap(find.byTooltip('Rename'));
      await tester.enterText(find.byType(TextFormField), 'Lower body');
      await tester.pump();
      await label('Save');
      expect(find.text('Lower body'), findsOneWidget);
      await tap(find.byTooltip('Remove'));
      await label('Remove');
      expect(find.text('Lower body'), findsNothing);
      expect(actions, [
        'user.locked',
        'user.active',
        'user.disabled',
        'exercise.rejected',
      ]);
    },
  );
}

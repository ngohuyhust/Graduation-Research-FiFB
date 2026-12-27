import 'dart:convert';
import 'package:fifb/app.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers.dart';

void main() {
  for (final size in [
    const Size(320, 640),
    const Size(800, 900),
    const Size(1280, 800),
  ]) {
    testWidgets('Admin reviews a program template at $size', (tester) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final template = <String, dynamic>{
        'id': 'full-body-2',
        'title': 'Full Body',
        'approved': true,
        'reviewedBy': null,
        'schedule': [1, 4],
        'slots': [
          ['squat', 'horizontal_push'],
          ['core'],
        ],
      };
      final writes = <bool>[];
      var failNextWrite = true;
      const path = '/api/v1/admin/recommendation-templates';
      final auth = createAuth((req) async {
        if (req.url.path.endsWith('/login')) return ok(tokenData());
        if (req.url.path.endsWith('/auth/me')) return ok(userData('admin'));
        expect(req.headers['Authorization'], 'Bearer access-1');
        if (!req.url.path.contains('recommendation-templates')) {
          return ok({'total': 0, 'totalPages': 0, 'items': []});
        }
        if (req.method == 'PATCH') {
          expect(req.url.path, '$path/full-body-2/review');
          if (failNextWrite) {
            failNextWrite = false;
            return failure(500, 'Could not record review');
          }
          final decision = jsonDecode(req.body)['approved'] as bool;
          writes.add(decision);
          template['approved'] = decision;
          template['reviewedBy'] = 'admin-1';
          return ok({'template': template});
        }
        expect(req.method, 'GET');
        expect(req.url.path, path);
        return ok({
          'items': [template],
          'ruleVersion': '1.0.0',
        });
      });
      await auth.login('admin@example.com', 'password123');
      await tester.pumpWidget(FiFBApp(auth: auth));
      await tester.pumpAndSettle();
      Future<void> tap(String text) async {
        final target = find.text(text).last;
        await tester.ensureVisible(target);
        await tester.tap(target);
        await tester.pumpAndSettle();
      }

      await tap('Review');
      expect(find.text('Active rule version 1.0.0'), findsOneWidget);
      await tap('Full Body');
      expect(find.text('Monday'), findsOneWidget);
      expect(find.text('Thursday'), findsOneWidget);
      expect(find.text('squat, horizontal push'), findsOneWidget);
      await tap('Withdraw approval');
      await tap('Cancel');
      expect(writes, isEmpty);
      await tap('Approve template');
      expect(find.text('Could not record review'), findsOneWidget);
      await tester.tap(find.byTooltip('Refresh templates'));
      await tester.pumpAndSettle();
      await tap('Full Body');
      await tap('Approve template');
      expect(find.text('Approve template'), findsNothing);
      await tap('Withdraw approval');
      await tap('Withdraw');
      expect(find.text('Unapproved'), findsOneWidget);
      await tap('Approve template');
      expect(find.text('Approved'), findsOneWidget);
      expect(writes, [true, false, true]);
      expect(tester.takeException(), isNull);
    });
  }
}

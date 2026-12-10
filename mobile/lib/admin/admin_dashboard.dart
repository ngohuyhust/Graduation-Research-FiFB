import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../auth/auth_repository.dart';
import '../auth/auth_controller.dart';

class AdminDashboard extends StatefulWidget {
  const AdminDashboard({super.key, required this.auth, required this.name});
  final AuthRepository auth;
  final String name;
  @override
  State<AdminDashboard> createState() => _AdminDashboardState();
}

class _AdminDashboardState extends State<AdminDashboard> {
  static const sections = [
    ('Pending exercises', 'exercises?status=pending&limit=1', 'review'),
    ('Accounts', 'users?limit=1', 'users'),
    ('Audit entries', 'audit-logs?limit=1', 'audit'),
  ];
  late Future<List<int>> counts = load();
  Future<List<int>> load() => Future.wait(
    sections.map((s) async {
      final data = await widget.auth.authorized('GET', '/admin/${s.$2}');
      return data['total'] as int;
    }),
  );
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Text(
        'Welcome, ${widget.name}',
        style: Theme.of(context).textTheme.titleLarge,
      ),
      FutureBuilder<List<int>>(
        future: counts,
        builder: (context, snapshot) => Column(
          children: [
            if (snapshot.connectionState != ConnectionState.done)
              const LinearProgressIndicator(),
            if (snapshot.hasError)
              Text(AuthController.messageFor(snapshot.error!)),
            for (final (i, section) in sections.indexed)
              Card(
                child: ListTile(
                  title: Text(section.$1),
                  trailing: Text(snapshot.data?[i].toString() ?? '—'),
                  onTap: () => context.go('/admin/${section.$3}'),
                ),
              ),
            TextButton(
              onPressed: () => setState(() => counts = load()),
              child: const Text('Refresh dashboard'),
            ),
          ],
        ),
      ),
    ],
  );
}

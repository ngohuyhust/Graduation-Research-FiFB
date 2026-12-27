import 'package:flutter/material.dart';
import '../auth/auth_controller.dart';
import '../auth/auth_repository.dart';

enum AdminRecordsKind {
  accounts('/admin/users'),
  audit('/admin/audit-logs'),
  exercises('/admin/exercises');

  const AdminRecordsKind(this.path);
  final String path;
}

class AdminRecords extends StatefulWidget {
  const AdminRecords({super.key, required this.auth, required this.kind});
  final AuthRepository auth;
  final AdminRecordsKind kind;
  @override
  State<AdminRecords> createState() => _AdminRecordsState();
}

class _AdminRecordsState extends State<AdminRecords> {
  int page = 1, pages = 1;
  List<Map<String, dynamic>> rows = [];
  bool busy = false;
  String? error;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load({
    int? target,
    String? mutation,
    Map<String, dynamic>? body,
  }) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      if (mutation != null) {
        await widget.auth.authorized('PATCH', mutation, body: body);
        if (!mounted) return;
      }
      var requested = target ?? page;
      final filter = widget.kind == AdminRecordsKind.exercises
          ? '&status=pending'
          : '';
      while (mounted) {
        final data = await widget.auth.authorized(
          'GET',
          '${widget.kind.path}?page=$requested&limit=20$filter',
        );
        if (!mounted) return;
        pages = data['totalPages'] as int;
        if (requested > 1 && requested > pages) {
          requested = pages < 1 ? 1 : pages;
          continue;
        }
        rows = (data['items'] as List).cast<Map<String, dynamic>>();
        page = requested;
        break;
      }
    } catch (e) {
      if (mounted) {
        rows = [];
        error = AuthController.messageFor(e);
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> decide(Map<String, dynamic> row, String status) async {
    final account = widget.kind == AdminRecordsKind.accounts;
    final reject = !account && status == 'rejected';
    var reason = '';
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, update) => AlertDialog(
          title: Text(
            'Set ${account ? row['email'] : row['name']} to $status?',
          ),
          content: reject
              ? TextField(
                  maxLength: 1000,
                  decoration: const InputDecoration(
                    labelText: 'Rejection reason',
                  ),
                  onChanged: (value) => update(() => reason = value.trim()),
                )
              : null,
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: reject && reason.isEmpty
                  ? null
                  : () => Navigator.pop(context, true),
              child: const Text('Confirm'),
            ),
          ],
        ),
      ),
    );
    if (mounted && confirmed == true) {
      await load(
        mutation:
            '${widget.kind.path}/${row['id']}/${account ? 'status' : 'review'}',
        body: {'status': status, if (reject) 'rejectionReason': reason},
      );
    }
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      if (widget.kind == AdminRecordsKind.exercises)
        Text(
          'Pending exercises',
          style: Theme.of(context).textTheme.titleLarge,
        ),
      Align(
        alignment: Alignment.centerRight,
        child: IconButton(
          tooltip: 'Refresh records',
          onPressed: busy ? null : load,
          icon: const Icon(Icons.refresh),
        ),
      ),
      if (busy) const LinearProgressIndicator(),
      if (error != null) Text(error!),
      if (!busy && error == null && rows.isEmpty)
        const Text('No records found.'),
      if (widget.kind == AdminRecordsKind.audit &&
          MediaQuery.sizeOf(context).width >= 760 &&
          rows.isNotEmpty)
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: DataTable(
            columns: [
              for (final title in [
                'Action',
                'Actor',
                'Entity',
                'Record',
                'Time',
              ])
                DataColumn(label: Text(title)),
            ],
            rows: [
              for (final row in rows)
                DataRow(
                  cells: [
                    for (final value in [
                      row['action'],
                      row['actor_email'] ?? row['actor_id'],
                      row['entity_type'],
                      row['entity_id'],
                      row['created_at'],
                    ])
                      DataCell(Text(value?.toString() ?? '—')),
                  ],
                ),
            ],
          ),
        )
      else
        for (final row in rows)
          Card(
            key: row['id'] == null ? null : ValueKey(row['id']),
            child: record(row),
          ),
      if (error == null && pages > 1)
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            IconButton(
              tooltip: 'Previous page',
              onPressed: busy || page == 1
                  ? null
                  : () => load(target: page - 1),
              icon: const Icon(Icons.chevron_left),
            ),
            Text('Page $page of $pages'),
            IconButton(
              tooltip: 'Next page',
              onPressed: busy || page >= pages
                  ? null
                  : () => load(target: page + 1),
              icon: const Icon(Icons.chevron_right),
            ),
          ],
        ),
    ],
  );

  Widget record(Map<String, dynamic> row) {
    if (widget.kind == AdminRecordsKind.audit) {
      return ListTile(
        title: Text(row['action'] as String),
        subtitle: Text(
          [
            row['actor_email'] ?? row['actor_id'],
            row['entity_type'],
            row['entity_id'],
            row['created_at'],
          ].whereType<String>().join('\n'),
        ),
      );
    }
    final account = widget.kind == AdminRecordsKind.accounts;
    return ExpansionTile(
      title: Text((account ? row['email'] : row['name']) as String),
      subtitle: Text(
        account ? "${row['role']} · ${row['status']}" : 'Pending review',
      ),
      children: [
        if (account && row['fullName'] != null) Text(row['fullName'] as String),
        if (!account)
          for (final step in (row['instructions'] as List? ?? []))
            ListTile(title: Text(step.toString())),
        Wrap(
          children: [
            for (final status
                in account
                    ? ['active', 'locked', 'disabled']
                    : ['approved', 'rejected'])
              if (row['status'] != status)
                TextButton(
                  onPressed: busy ? null : () => decide(row, status),
                  child: Text(
                    const {
                      'active': 'Activate',
                      'locked': 'Lock',
                      'disabled': 'Disable',
                      'approved': 'Approve',
                      'rejected': 'Reject',
                    }[status]!,
                  ),
                ),
          ],
        ),
      ],
    );
  }
}

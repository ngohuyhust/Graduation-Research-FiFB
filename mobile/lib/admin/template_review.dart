import 'package:flutter/material.dart';
import '../auth/auth_controller.dart';
import '../auth/auth_repository.dart';
import '../workouts/workout_repository.dart' show weekdays;

class TemplateReview extends StatefulWidget {
  const TemplateReview({super.key, required this.auth});
  final AuthRepository auth;

  @override
  State<TemplateReview> createState() => _TemplateReviewState();
}

class _TemplateReviewState extends State<TemplateReview> {
  static const path = '/admin/recommendation-templates';
  List<Map<String, dynamic>> templates = [];
  String? version, error;
  bool busy = false;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load({String? id, bool? approved}) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      if (id != null) {
        await widget.auth.authorized(
          'PATCH',
          '$path/${Uri.encodeComponent(id)}/review',
          body: {'approved': approved},
        );
        if (!mounted) return;
      }
      final catalog = await widget.auth.authorized('GET', path);
      if (!mounted) return;
      templates = (catalog['items'] as List).cast<Map<String, dynamic>>();
      version = catalog['ruleVersion'] as String;
    } catch (e) {
      if (!mounted) return;
      templates = [];
      version = null;
      error = AuthController.messageFor(e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> withdraw(Map<String, dynamic> template) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Withdraw approval for ${template['title']}?'),
        content: const Text(
          'Members will no longer be able to generate or confirm a program using this template.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Withdraw'),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      await load(id: template['id'] as String, approved: false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Program templates'),
          subtitle: version == null
              ? null
              : Text('Active rule version $version'),
          trailing: IconButton(
            tooltip: 'Refresh templates',
            onPressed: busy ? null : load,
            icon: const Icon(Icons.refresh),
          ),
        ),
        if (busy) const LinearProgressIndicator(),
        if (error != null) Text(error!),
        if (version != null && templates.isEmpty)
          const Text('No program templates available.'),
        for (final template in templates) buildTemplate(template),
      ],
    );
  }

  Widget buildTemplate(Map<String, dynamic> template) {
    final approved = template['approved'] as bool;
    final reviewed = template['reviewedBy'] != null;
    final schedule = (template['schedule'] as List).cast<int>();
    final slots = template['slots'] as List;
    return Card(
      key: ValueKey(template['id']),
      child: ExpansionTile(
        title: Text(template['title'] as String),
        subtitle: Text(approved ? 'Approved' : 'Unapproved'),
        expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        children: [
          for (var i = 0; i < schedule.length; i++)
            ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(weekdays[schedule[i] - 1]),
              subtitle: Text(
                (slots[i] as List)
                    .cast<String>()
                    .map((s) => s.replaceAll('_', ' '))
                    .join(', '),
              ),
            ),
          Wrap(
            spacing: 8,
            children: [
              if (!approved || !reviewed)
                FilledButton(
                  onPressed: busy
                      ? null
                      : () =>
                            load(id: template['id'] as String, approved: true),
                  child: const Text('Approve template'),
                ),
              if (approved)
                OutlinedButton(
                  onPressed: busy ? null : () => withdraw(template),
                  child: const Text('Withdraw approval'),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

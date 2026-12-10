import 'package:flutter/material.dart';
import '../auth/auth_controller.dart';
import '../auth/auth_repository.dart';

class TaxonomyEditor extends StatefulWidget {
  const TaxonomyEditor({super.key, required this.auth});
  final AuthRepository auth;
  @override
  State<TaxonomyEditor> createState() => _TaxonomyEditorState();
}

class _TaxonomyEditorState extends State<TaxonomyEditor> {
  static const kinds = {
    'bodyParts': 'Body parts',
    'equipments': 'Equipment',
    'muscles': 'Muscles',
  };
  String kind = 'bodyParts';
  String? error;
  List<Map<String, dynamic>>? items;
  bool busy = false;

  Future<void> load({String? method, String? id, String? name}) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = null;
    });
    final path = '/exercise-taxonomy/$kind';
    try {
      if (method != null) {
        await widget.auth.authorized(
          method,
          id == null ? path : '$path/$id',
          body: name == null ? null : {'name': name},
        );
        if (!mounted) return;
      }
      final data = await widget.auth.authorized('GET', path);
      if (mounted) items = (data['items'] as List).cast<Map<String, dynamic>>();
    } catch (e) {
      if (mounted) {
        error = AuthController.messageFor(e);
        items = null;
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> edit(String method, [Map<String, dynamic>? item]) async {
    final remove = method == 'DELETE';
    var name = item?['name'] as String? ?? '';
    final result = await showDialog<bool>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, update) => AlertDialog(
          title: Text(
            remove
                ? 'Remove $name?'
                : item == null
                ? 'Add taxonomy item'
                : 'Rename $name',
          ),
          content: remove
              ? null
              : TextFormField(
                  initialValue: name,
                  maxLength: 120,
                  decoration: const InputDecoration(labelText: 'Name'),
                  onChanged: (s) => update(() => name = s.trim()),
                ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: !remove && name.isEmpty
                  ? null
                  : () => Navigator.pop(context, true),
              child: Text(remove ? 'Remove' : 'Save'),
            ),
          ],
        ),
      ),
    );
    if (mounted && result == true) {
      await load(
        method: method,
        id: item?['id'] as String?,
        name: remove ? null : name,
      );
    }
  }

  @override
  Widget build(BuildContext context) => Card(
    child: ExpansionTile(
      title: const Text('Exercise taxonomy'),
      onExpansionChanged: (open) {
        if (open && items == null) load();
      },
      children: [
        DropdownButton<String>(
          value: kind,
          items: [
            for (final e in kinds.entries)
              DropdownMenuItem(value: e.key, child: Text(e.value)),
          ],
          onChanged: busy
              ? null
              : (value) {
                  if (value == null) return;
                  kind = value;
                  items = null;
                  load();
                },
        ),
        if (busy) const LinearProgressIndicator(),
        if (error != null) Text(error!),
        Wrap(
          children: [
            TextButton(
              onPressed: busy ? null : () => edit('POST'),
              child: const Text('Add item'),
            ),
            IconButton(
              tooltip: 'Refresh taxonomy',
              onPressed: busy ? null : load,
              icon: const Icon(Icons.refresh),
            ),
          ],
        ),
        for (final item in items ?? <Map<String, dynamic>>[])
          ListTile(
            title: Text(item['name'] as String),
            trailing: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                IconButton(
                  tooltip: 'Rename',
                  onPressed: busy ? null : () => edit('PATCH', item),
                  icon: const Icon(Icons.edit_outlined),
                ),
                IconButton(
                  tooltip: 'Remove',
                  onPressed: busy ? null : () => edit('DELETE', item),
                  icon: const Icon(Icons.delete_outline),
                ),
              ],
            ),
          ),
      ],
    ),
  );
}

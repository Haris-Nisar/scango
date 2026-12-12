import 'package:material_ui/material_ui.dart';

/// Top-bar title with the active shopping session ID underneath, using the same
/// `Session: <id>` wording as the Home header. Shows only the title when no
/// session is active.
class SessionTitle extends StatelessWidget {
  final String title;
  final String? sessionId;
  final Color titleColor;
  final Color sessionColor;
  final double titleSize;
  final CrossAxisAlignment alignment;

  const SessionTitle({
    super.key,
    required this.title,
    this.sessionId,
    required this.titleColor,
    required this.sessionColor,
    this.titleSize = 18.0,
    this.alignment = CrossAxisAlignment.start,
  });

  @override
  Widget build(BuildContext context) {
    final titleText = Text(
      title,
      style: TextStyle(color: titleColor, fontSize: titleSize, fontWeight: FontWeight.bold),
    );
    final id = sessionId?.trim();
    if (id == null || id.isEmpty) return titleText;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: alignment,
      children: [
        titleText,
        const SizedBox(height: 1),
        Text(
          'Session: $id',
          key: const Key('top_bar_session_id'),
          style: TextStyle(color: sessionColor, fontSize: 11, fontWeight: FontWeight.w600),
        ),
      ],
    );
  }
}

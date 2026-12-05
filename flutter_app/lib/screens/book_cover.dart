import 'package:flutter/material.dart';

import '../app_theme.dart';
import '../domain.dart';

Color bookAccent(Book book) => switch (book.id) {
  'book2' => const Color(0xFF9F265A),
  'book3' => const Color(0xFF9A4E12),
  'book4' => const Color(0xFF246854),
  _ => brandNavy,
};

class BookCover extends StatelessWidget {
  const BookCover({super.key, required this.book, this.height = 88});

  final Book book;
  final double height;

  @override
  Widget build(BuildContext context) {
    final source = switch (book.id) {
      'book1' ||
      'book2' ||
      'book3' ||
      'book4' => 'assets/images/book-covers/${book.id}.jpg',
      _ => null,
    };
    final accent = bookAccent(book);
    final fallback = ColoredBox(
      color: accent,
      child: const Center(
        child: Icon(Icons.auto_stories_rounded, color: Colors.white),
      ),
    );

    return ExcludeSemantics(
      child: Container(
        width: height * (935 / 1280),
        height: height,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(7),
          boxShadow: [
            BoxShadow(
              color: accent.withValues(alpha: .26),
              blurRadius: 9,
              offset: const Offset(2, 4),
            ),
          ],
        ),
        clipBehavior: Clip.antiAlias,
        child: source == null
            ? fallback
            : Image.asset(
                source,
                fit: BoxFit.cover,
                cacheHeight: (height * MediaQuery.devicePixelRatioOf(context))
                    .ceil()
                    .clamp(1, 1280),
                errorBuilder: (_, _, _) => fallback,
              ),
      ),
    );
  }
}

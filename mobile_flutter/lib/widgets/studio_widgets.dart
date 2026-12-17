import 'package:flutter/material.dart';
import '../theme/studio_theme.dart';

/// Bespoke flat pressroom emblem loaded from the generated app icon asset.
class StudioBrandMark extends StatelessWidget {
  final double size;
  const StudioBrandMark({super.key, this.size = 28});

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular((size * 0.24).clamp(6, 12)),
      child: Image.asset(
        'assets/icon/app_icon.png',
        width: size,
        height: size,
        fit: BoxFit.cover,
        errorBuilder: (_, __, ___) => Container(
          width: size,
          height: size,
          color: StudioColors.accent,
          alignment: Alignment.center,
          child: Icon(
            Icons.description_outlined,
            size: size * 0.56,
            color: Colors.white,
          ),
        ),
      ),
    );
  }
}

/// Signature detail: subtle printer registration crop marks framing archival paper cards.
class CropMarkFrame extends StatelessWidget {
  final Widget child;
  final EdgeInsets padding;
  final Color? backgroundColor;

  const CropMarkFrame({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.backgroundColor,
  });

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Container(
          width: double.infinity,
          padding: padding,
          decoration: BoxDecoration(
            color: backgroundColor ?? StudioColors.surface,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: StudioColors.hairlineStrong),
            boxShadow: const [
              BoxShadow(
                color: Color(0x0F1A1917),
                blurRadius: 14,
                offset: Offset(0, 4),
              ),
            ],
          ),
          child: child,
        ),
        const Positioned(top: -5, left: -5, child: _CropCorner(top: true, left: true)),
        const Positioned(top: -5, right: -5, child: _CropCorner(top: true, left: false)),
        const Positioned(bottom: -5, left: -5, child: _CropCorner(top: false, left: true)),
        const Positioned(bottom: -5, right: -5, child: _CropCorner(top: false, left: false)),
      ],
    );
  }
}

class _CropCorner extends StatelessWidget {
  final bool top;
  final bool left;
  const _CropCorner({required this.top, required this.left});

  @override
  Widget build(BuildContext context) {
    const side = BorderSide(color: StudioColors.cropMark, width: 1);
    return IgnorePointer(
      child: Container(
        width: 8,
        height: 8,
        decoration: BoxDecoration(
          border: Border(
            top: top ? side : BorderSide.none,
            bottom: top ? BorderSide.none : side,
            left: left ? side : BorderSide.none,
            right: left ? BorderSide.none : side,
          ),
        ),
      ),
    );
  }
}

/// 3-box Bangladeshi NCTB subject code cells.
class SubjectCodeBoxes extends StatelessWidget {
  final List<String> digits;
  final double cellSize;

  const SubjectCodeBoxes({
    super.key,
    required this.digits,
    this.cellSize = 20,
  });

  @override
  Widget build(BuildContext context) {
    final normalized = List<String>.generate(
      3,
      (i) => i < digits.length ? digits[i] : '',
    );
    return Directionality(
      textDirection: TextDirection.ltr,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (int i = 0; i < 3; i++)
            Container(
              width: cellSize,
              height: cellSize,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: StudioColors.surface,
                border: Border(
                  top: const BorderSide(color: StudioColors.inkPrimary, width: 1),
                  bottom: const BorderSide(color: StudioColors.inkPrimary, width: 1),
                  left: const BorderSide(color: StudioColors.inkPrimary, width: 1),
                  right: i == 2
                      ? const BorderSide(color: StudioColors.inkPrimary, width: 1)
                      : BorderSide.none,
                ),
              ),
              child: Text(
                normalized[i],
                style: monoStyle(
                  fontSize: cellSize * 0.54,
                  fontWeight: FontWeight.w600,
                  color: StudioColors.inkPrimary,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Quiet pressroom segmented switcher with nested radii (10px outer / 7px inner).
class StudioSegmented<T> extends StatelessWidget {
  final List<(T value, String label)> items;
  final T selected;
  final ValueChanged<T> onChanged;
  final double height;

  const StudioSegmented({
    super.key,
    required this.items,
    required this.selected,
    required this.onChanged,
    this.height = 36,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: StudioColors.surfaceRaised,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        children: items.map((item) {
          final isSelected = item.$1 == selected;
          return Expanded(
            child: GestureDetector(
              onTap: () => onChanged(item.$1),
              child: AnimatedContainer(
                duration: StudioMotion.fast,
                curve: StudioMotion.easeOut,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: isSelected ? StudioColors.surface : Colors.transparent,
                  borderRadius: BorderRadius.circular(7),
                  border: isSelected
                      ? Border.all(color: StudioColors.hairline)
                      : null,
                ),
                child: Text(
                  item.$2,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
                    color: isSelected
                        ? StudioColors.inkPrimary
                        : StudioColors.inkSecondary,
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

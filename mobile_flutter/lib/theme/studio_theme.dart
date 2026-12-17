import 'dart:ui' show FontFeature;
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class StudioColors {
  // Warm-graphite pressroom neutral ramp
  static const deskBg = Color(0xFFECEAE4);
  static const chromeBg = Color(0xFFF5F4F0);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceRaised = Color(0xFFF0EEE8);
  static const surfaceSubtle = Color(0xFFFAF9F6);

  // Quiet hairlines (ink at 9% and 16%)
  static const hairline = Color(0x171A1917);
  static const hairlineStrong = Color(0x291A1917);
  static const cropMark = Color(0x471A1917);

  // Three text roles
  static const inkPrimary = Color(0xFF1A1917);
  static const inkSecondary = Color(0xFF54514B);
  static const inkMuted = Color(0xFF76726A);

  // Single pressroom board-exam green accent (4.5:1+ contrast)
  static const accent = Color(0xFF0E5A38);
  static const accentHover = Color(0xFF0A462B);
  static const accentTint = Color(0x140E5A38);
  static const accentBorder = Color(0x520E5A38);

  // Semantic danger / live recording
  static const danger = Color(0xFFB91C1C);
  static const dangerTint = Color(0x12B91C1C);
  static const dangerBorder = Color(0x3DB91C1C);
}

class StudioMotion {
  static const Duration fast = Duration(milliseconds: 140);
  static const Duration normal = Duration(milliseconds: 220);
  static const Curve easeOut = Curves.easeOutCubic;
}

TextStyle monoStyle({
  double fontSize = 12,
  FontWeight fontWeight = FontWeight.w500,
  Color color = StudioColors.inkSecondary,
}) {
  return GoogleFonts.ibmPlexMono(
    fontSize: fontSize,
    fontWeight: fontWeight,
    color: color,
    fontFeatures: const [FontFeature.tabularFigures()],
  );
}

TextStyle paperTextStyle(
  String language, {
  double fontSize = 14.5,
  FontWeight fontWeight = FontWeight.w400,
  Color color = StudioColors.inkPrimary,
  FontStyle fontStyle = FontStyle.normal,
}) {
  if (language == 'ar') {
    // Arabic RTL rule: zero letter spacing, never italic
    return GoogleFonts.amiri(
      fontSize: fontSize + 1.5,
      fontWeight: fontWeight,
      color: color,
      letterSpacing: 0,
      height: 1.65,
    );
  }
  if (language == 'bn') {
    return GoogleFonts.notoSerifBengali(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color,
      fontStyle: fontStyle,
      height: 1.55,
    );
  }
  return GoogleFonts.ebGaramond(
    fontSize: fontSize + 1,
    fontWeight: fontWeight,
    color: color,
    fontStyle: fontStyle,
    height: 1.45,
  );
}

TextDirection paperDirection(String language) {
  return language == 'ar' ? TextDirection.rtl : TextDirection.ltr;
}

ThemeData buildStudioTheme() {
  final baseText = GoogleFonts.ibmPlexSansTextTheme();
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: StudioColors.chromeBg,
    splashFactory: InkRipple.splashFactory,
    colorScheme: const ColorScheme.light(
      primary: StudioColors.accent,
      onPrimary: Colors.white,
      secondary: StudioColors.inkPrimary,
      onSecondary: Colors.white,
      surface: StudioColors.surface,
      onSurface: StudioColors.inkPrimary,
      error: StudioColors.danger,
      onError: Colors.white,
    ),
    textTheme: baseText.apply(
      bodyColor: StudioColors.inkPrimary,
      displayColor: StudioColors.inkPrimary,
    ),
    appBarTheme: AppBarTheme(
      backgroundColor: StudioColors.surface,
      foregroundColor: StudioColors.inkPrimary,
      elevation: 0,
      scrolledUnderElevation: 0,
      toolbarHeight: 56,
      centerTitle: false,
      titleTextStyle: GoogleFonts.ibmPlexSans(
        fontSize: 15,
        fontWeight: FontWeight.w600,
        color: StudioColors.inkPrimary,
      ),
      shape: const Border(
        bottom: BorderSide(color: StudioColors.hairline, width: 1),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: StudioColors.surfaceSubtle,
      isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      hintStyle: const TextStyle(
        color: StudioColors.inkMuted,
        fontSize: 13,
        fontWeight: FontWeight.w400,
      ),
      labelStyle: const TextStyle(
        color: StudioColors.inkSecondary,
        fontSize: 12,
        fontWeight: FontWeight.w500,
      ),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(color: StudioColors.hairlineStrong),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(color: StudioColors.hairlineStrong),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(color: StudioColors.accent, width: 1.5),
      ),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: StudioColors.accent,
        foregroundColor: Colors.white,
        elevation: 0,
        minimumSize: const Size(0, 44),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        textStyle: GoogleFonts.ibmPlexSans(
          fontSize: 14,
          fontWeight: FontWeight.w500,
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: StudioColors.inkPrimary,
        backgroundColor: StudioColors.surface,
        side: const BorderSide(color: StudioColors.hairlineStrong),
        minimumSize: const Size(0, 40),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        textStyle: GoogleFonts.ibmPlexSans(
          fontSize: 13,
          fontWeight: FontWeight.w500,
        ),
      ),
    ),
    cardTheme: CardThemeData(
      color: StudioColors.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: StudioColors.hairline),
      ),
    ),
    dividerTheme: const DividerThemeData(
      color: StudioColors.hairline,
      thickness: 1,
      space: 1,
    ),
  );
}

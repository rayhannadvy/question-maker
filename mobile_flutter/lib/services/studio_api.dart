import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import '../models/exam_models.dart';

class StudioApiException implements Exception {
  final String message;
  final int? statusCode;
  const StudioApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

class AuthResponse {
  final PublicUser user;
  final String token;
  const AuthResponse({required this.user, required this.token});
}

class StudioApi {
  /// Points directly to your live Vercel backend synced with Supabase Postgres.
  static const String baseUrl = 'https://bd-exam-paper-studio.vercel.app';

  final http.Client _client = http.Client();

  Map<String, String> _headers([String? token]) {
    return {
      'Content-Type': 'application/json',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }

  Map<String, dynamic> _parseJsonSafe(http.Response res) {
    try {
      final decoded = jsonDecode(res.body);
      if (decoded is Map<String, dynamic>) return decoded;
      return {'error': 'Unexpected server response'};
    } catch (_) {
      final snippet = res.body.length > 120 ? res.body.substring(0, 120) : res.body;
      return {
        'error': res.statusCode == 504
            ? 'Server timed out. Please try again.'
            : 'Server returned status ${res.statusCode}: $snippet',
      };
    }
  }

  Future<AuthResponse> login({
    required String email,
    required String password,
  }) async {
    final res = await _client.post(
      Uri.parse('$baseUrl/api/auth/login'),
      headers: _headers(),
      body: jsonEncode({'email': email.trim(), 'password': password}),
    );
    final data = _parseJsonSafe(res);
    if (res.statusCode >= 400 || data['user'] == null || data['token'] == null) {
      throw StudioApiException(
        (data['error'] ?? 'Invalid email or password').toString(),
        statusCode: res.statusCode,
      );
    }
    return AuthResponse(
      user: PublicUser.fromJson(Map<String, dynamic>.from(data['user'] as Map)),
      token: data['token'].toString(),
    );
  }

  Future<AuthResponse> register({
    required String email,
    required String password,
    required String fullName,
    required String institutionName,
    String designation = 'Assistant Teacher',
    String institutionType = 'school',
    String institutionAddress = '',
    String eiin = '',
  }) async {
    final res = await _client.post(
      Uri.parse('$baseUrl/api/auth/register'),
      headers: _headers(),
      body: jsonEncode({
        'email': email.trim(),
        'password': password,
        'fullName': fullName.trim(),
        'designation': designation.trim(),
        'institutionType': institutionType,
        'institutionName': institutionName.trim(),
        'institutionAddress': institutionAddress.trim(),
        'eiin': eiin.trim(),
      }),
    );
    final data = _parseJsonSafe(res);
    if (res.statusCode >= 400 || data['user'] == null || data['token'] == null) {
      throw StudioApiException(
        (data['error'] ?? 'Registration failed').toString(),
        statusCode: res.statusCode,
      );
    }
    return AuthResponse(
      user: PublicUser.fromJson(Map<String, dynamic>.from(data['user'] as Map)),
      token: data['token'].toString(),
    );
  }

  Future<PublicUser?> fetchMe(String token) async {
    final res = await _client.get(
      Uri.parse('$baseUrl/api/auth/me'),
      headers: _headers(token),
    );
    if (res.statusCode >= 400) return null;
    final data = _parseJsonSafe(res);
    if (data['user'] is Map) {
      return PublicUser.fromJson(Map<String, dynamic>.from(data['user'] as Map));
    }
    return null;
  }

  Future<void> syncDraft(String token, ExamPaper paper) async {
    await _client.post(
      Uri.parse('$baseUrl/api/user/data'),
      headers: _headers(token),
      body: jsonEncode({
        'type': 'sync-draft',
        'paper': paper.toJson(),
      }),
    );
  }

  Future<PublicUser> savePaper(String token, ExamPaper paper) async {
    final res = await _client.post(
      Uri.parse('$baseUrl/api/user/data'),
      headers: _headers(token),
      body: jsonEncode({
        'type': 'save-paper',
        'id': paper.id,
        'title': paper.title,
        'paper': paper.toJson(),
      }),
    );
    final data = _parseJsonSafe(res);
    if (res.statusCode >= 400 || data['user'] == null) {
      throw StudioApiException(
        (data['error'] ?? 'Could not save paper').toString(),
        statusCode: res.statusCode,
      );
    }
    return PublicUser.fromJson(Map<String, dynamic>.from(data['user'] as Map));
  }

  Future<PublicUser> deleteSavedPaper(String token, String paperId) async {
    final res = await _client.delete(
      Uri.parse('$baseUrl/api/user/data'),
      headers: _headers(token),
      body: jsonEncode({'kind': 'paper', 'id': paperId}),
    );
    final data = _parseJsonSafe(res);
    if (res.statusCode >= 400 || data['user'] == null) {
      throw StudioApiException(
        (data['error'] ?? 'Could not delete paper').toString(),
        statusCode: res.statusCode,
      );
    }
    return PublicUser.fromJson(Map<String, dynamic>.from(data['user'] as Map));
  }

  Future<List<ExamQuestion>> scanQuestionImage({
    required Uint8List imageBytes,
    required String language,
    required String format,
    required String questionKind,
    String? userHint,
  }) async {
    final b64 = 'data:image/jpeg;base64,${base64Encode(imageBytes)}';
    final baseHint = questionKind == 'srijonshil'
        ? 'Extract the complete Srijonshil creative question including the passage/poem/table stimulus and all sub-questions (ক, খ, গ, ঘ).'
        : questionKind == 'mcq'
            ? 'Extract the complete MCQ question stem, any stimulus box or Roman i/ii/iii statements, and all 4 answer options (ক, খ, গ, ঘ).'
            : 'Extract the full question text cleanly.';
    final combinedPrompt =
        (userHint != null && userHint.trim().isNotEmpty)
            ? '$baseHint Additional instruction: ${userHint.trim()}'
            : baseHint;

    final res = await _client.post(
      Uri.parse('$baseUrl/api/ocr'),
      headers: _headers(),
      body: jsonEncode({
        'imageBase64': b64,
        'mimeType': 'image/jpeg',
        'language': language,
        'format': format,
        'customPrompt': combinedPrompt,
      }),
    );
    final data = _parseJsonSafe(res);
    if (res.statusCode >= 400) {
      throw StudioApiException(
        (data['error'] ?? 'OCR scan failed').toString(),
        statusCode: res.statusCode,
      );
    }
    final list = data['questions'] as List<dynamic>? ?? [];
    return list
        .map((e) => ExamQuestion.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
  }

  Future<Uint8List> exportPdf({
    required ExamPaper paper,
    required String imposition, // a4-portrait | booklet-4up | two-up-cut
  }) async {
    final res = await _client.post(
      Uri.parse('$baseUrl/api/export/pdf'),
      headers: _headers(),
      body: jsonEncode({
        'paper': paper.toJson(),
        'imposition': imposition,
      }),
    );
    if (res.statusCode >= 400) {
      final data = _parseJsonSafe(res);
      throw StudioApiException(
        (data['error'] ?? 'PDF export failed').toString(),
        statusCode: res.statusCode,
      );
    }
    return res.bodyBytes;
  }

  Future<Uint8List> exportDocx({required ExamPaper paper}) async {
    final res = await _client.post(
      Uri.parse('$baseUrl/api/export/docx'),
      headers: _headers(),
      body: jsonEncode({'paper': paper.toJson()}),
    );
    if (res.statusCode >= 400) {
      final data = _parseJsonSafe(res);
      throw StudioApiException(
        (data['error'] ?? 'DOCX export failed').toString(),
        statusCode: res.statusCode,
      );
    }
    return res.bodyBytes;
  }
}

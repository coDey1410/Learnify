import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../../../core/api_client.dart';
import '../../../core/constants.dart';
import '../domain/models/user.dart';

abstract class AuthRepository {
  Future<User> login({
    required String emailOrUsername,
    required String password,
  });

  Future<User> register({
    required String username,
    required String email,
    required String password,
    required String displayName,
  });

  Future<User> getMe();
  Future<User?> getStoredUser();
  Future<void> logout();
}

class AuthRepositoryImpl implements AuthRepository {
  final Dio dio;
  final FlutterSecureStorage storage;

  AuthRepositoryImpl({
    required this.dio,
    required this.storage,
  });

  @override
  Future<User> login({
    required String emailOrUsername,
    required String password,
  }) async {
    try {
      final response = await dio.post(
        '/auth/login',
        data: {
          'email_or_username': emailOrUsername.trim(),
          'password': password,
        },
      );

      final data = response.data as Map<String, dynamic>;
      final accessToken = data['access_token'] as String;
      final refreshToken = data['refresh_token'] as String?;
      final userData = data['user'] as Map<String, dynamic>;
      final user = User.fromJson(userData);

      await storage.write(key: AppConstants.accessTokenKey, value: accessToken);
      if (refreshToken != null) {
        await storage.write(
          key: AppConstants.refreshTokenKey,
          value: refreshToken,
        );
      }
      await storage.write(
        key: AppConstants.userDataKey,
        value: jsonEncode(user.toJson()),
      );

      return user;
    } on DioException catch (e) {
      final errorMsg = _extractErrorMessage(e, 'Failed to log in');
      throw Exception(errorMsg);
    }
  }

  @override
  Future<User> register({
    required String username,
    required String email,
    required String password,
    required String displayName,
  }) async {
    try {
      final response = await dio.post(
        '/auth/register',
        data: {
          'username': username.trim().toLowerCase(),
          'email': email.trim().toLowerCase(),
          'password': password,
          'display_name': displayName.trim(),
        },
      );

      final data = response.data as Map<String, dynamic>;
      final accessToken = data['access_token'] as String;
      final refreshToken = data['refresh_token'] as String?;
      final userData = data['user'] as Map<String, dynamic>;
      final user = User.fromJson(userData);

      await storage.write(key: AppConstants.accessTokenKey, value: accessToken);
      if (refreshToken != null) {
        await storage.write(
          key: AppConstants.refreshTokenKey,
          value: refreshToken,
        );
      }
      await storage.write(
        key: AppConstants.userDataKey,
        value: jsonEncode(user.toJson()),
      );

      return user;
    } on DioException catch (e) {
      final errorMsg = _extractErrorMessage(e, 'Failed to register account');
      throw Exception(errorMsg);
    }
  }

  @override
  Future<User> getMe() async {
    try {
      final response = await dio.get('/auth/me');
      final user = User.fromJson(response.data as Map<String, dynamic>);
      await storage.write(
        key: AppConstants.userDataKey,
        value: jsonEncode(user.toJson()),
      );
      return user;
    } on DioException catch (e) {
      final errorMsg = _extractErrorMessage(e, 'Failed to get user profile');
      throw Exception(errorMsg);
    }
  }

  @override
  Future<User?> getStoredUser() async {
    try {
      final token = await storage.read(key: AppConstants.accessTokenKey);
      if (token == null || token.isEmpty) {
        return null;
      }

      // Check cached user first for instant display
      final cachedJson = await storage.read(key: AppConstants.userDataKey);
      User? cachedUser;
      if (cachedJson != null && cachedJson.isNotEmpty) {
        try {
          cachedUser = User.fromJson(jsonDecode(cachedJson) as Map<String, dynamic>);
        } catch (_) {}
      }

      // Validate session with backend /auth/me
      try {
        final freshUser = await getMe();
        return freshUser;
      } catch (e) {
        // If cached user is available and error was not 401, return cached
        if (cachedUser != null && e is! DioException) {
          return cachedUser;
        }
        await logout();
        return null;
      }
    } catch (_) {
      await logout();
      return null;
    }
  }

  @override
  Future<void> logout() async {
    await storage.delete(key: AppConstants.accessTokenKey);
    await storage.delete(key: AppConstants.refreshTokenKey);
    await storage.delete(key: AppConstants.userDataKey);
  }

  String _extractErrorMessage(DioException e, String fallback) {
    if (e.response?.data != null) {
      final data = e.response!.data;
      if (data is Map<String, dynamic>) {
        if (data['detail'] is String) {
          return data['detail'] as String;
        } else if (data['detail'] is List) {
          final errors = data['detail'] as List;
          if (errors.isNotEmpty && errors.first is Map && errors.first['msg'] != null) {
            return errors.first['msg'] as String;
          }
        }
      }
    }
    return e.message ?? fallback;
  }
}

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  final dio = ref.watch(apiClientProvider);
  final storage = ref.watch(secureStorageProvider);
  return AuthRepositoryImpl(dio: dio, storage: storage);
});


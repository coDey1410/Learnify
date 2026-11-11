import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'constants.dart';

final secureStorageProvider = Provider<FlutterSecureStorage>((ref) {
  return const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );
});

typedef OnAuthFailureCallback = void Function();

class AuthInterceptor extends QueuedInterceptor {
  final FlutterSecureStorage storage;
  final Dio dio;
  final OnAuthFailureCallback? onAuthFailure;

  AuthInterceptor({
    required this.storage,
    required this.dio,
    this.onAuthFailure,
  });

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    options.headers['Accept'] = 'application/json';
    if (!options.headers.containsKey('Content-Type')) {
      options.headers['Content-Type'] = 'application/json';
    }

    final token = await storage.read(key: AppConstants.accessTokenKey);
    if (token != null && token.isNotEmpty) {
      if (!options.headers.containsKey('Authorization')) {
        options.headers['Authorization'] = 'Bearer $token';
      }
    }
    handler.next(options);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final path = err.requestOptions.path;
    final isAuthEndpoint = path.contains('/auth/login') ||
        path.contains('/auth/register') ||
        path.contains('/auth/refresh');

    if (err.response?.statusCode == 401 && !isAuthEndpoint) {
      final refreshToken = await storage.read(key: AppConstants.refreshTokenKey);
      if (refreshToken == null || refreshToken.isEmpty) {
        await _clearSession();
        return handler.next(err);
      }

      try {
        final refreshDio = Dio(
          BaseOptions(
            baseUrl: AppConstants.apiBaseUrl,
            connectTimeout: const Duration(seconds: 10),
            receiveTimeout: const Duration(seconds: 10),
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            },
          ),
        );

        final refreshResponse = await refreshDio.post(
          '/auth/refresh',
          data: {'refresh_token': refreshToken},
        );

        if (refreshResponse.statusCode == 200) {
          final data = refreshResponse.data as Map<String, dynamic>;
          final newAccessToken = data['access_token'] as String;
          await storage.write(
            key: AppConstants.accessTokenKey,
            value: newAccessToken,
          );

          if (data['refresh_token'] != null) {
            await storage.write(
              key: AppConstants.refreshTokenKey,
              value: data['refresh_token'] as String,
            );
          }

          // Retry original failed request
          final requestOptions = err.requestOptions;
          requestOptions.headers['Authorization'] = 'Bearer $newAccessToken';

          final response = await dio.fetch(requestOptions);
          return handler.resolve(response);
        } else {
          await _clearSession();
          return handler.next(err);
        }
      } catch (_) {
        await _clearSession();
        return handler.next(err);
      }
    }

    handler.next(err);
  }

  Future<void> _clearSession() async {
    await storage.delete(key: AppConstants.accessTokenKey);
    await storage.delete(key: AppConstants.refreshTokenKey);
    await storage.delete(key: AppConstants.userDataKey);
    onAuthFailure?.call();
  }
}

class AuthStateNotifierBridge {
  static void Function()? onSessionExpired;
}

final apiClientProvider = Provider<Dio>((ref) {
  final storage = ref.watch(secureStorageProvider);

  final dio = Dio(
    BaseOptions(
      baseUrl: AppConstants.apiBaseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 15),
      sendTimeout: const Duration(seconds: 15),
    ),
  );

  dio.interceptors.add(
    AuthInterceptor(
      storage: storage,
      dio: dio,
      onAuthFailure: () {
        AuthStateNotifierBridge.onSessionExpired?.call();
      },
    ),
  );

  return dio;
});

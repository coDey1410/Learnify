import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../features/auth/presentation/auth_controller.dart';
import '../features/auth/presentation/login_screen.dart';
import '../features/auth/presentation/register_screen.dart';
import '../features/daily_logs/presentation/dashboard_screen.dart';
import '../features/posts/presentation/post_editor_screen.dart';
import '../features/posts/presentation/post_reader_screen.dart';
import '../features/profile/presentation/profile_screen.dart';
import 'constants.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final authListenable = ref.watch(authListenableProvider);

  return GoRouter(
    initialLocation: AppConstants.routeDashboard,
    refreshListenable: authListenable,
    redirect: (BuildContext context, GoRouterState state) {
      final authState = ref.read(authStateProvider);

      // Still checking initial session
      if (authState.isInitial) {
        return null;
      }

      final isAuthenticated = authState.isAuthenticated;
      final location = state.uri.path;

      final isAuthRoute = location == AppConstants.routeLogin ||
          location == AppConstants.routeRegister;

      // Public routes: /u/:username, /p/:slug
      final isPublicRoute =
          location.startsWith('/u/') || location.startsWith('/p/');

      if (isPublicRoute) {
        return null; // Always allow access
      }

      final isGuardedRoute = location == AppConstants.routeDashboard ||
          location == AppConstants.routeComposePost ||
          location.startsWith('/log');

      if (!isAuthenticated && isGuardedRoute) {
        return AppConstants.routeLogin;
      }

      if (isAuthenticated && isAuthRoute) {
        return AppConstants.routeDashboard;
      }

      if (location == '/') {
        return isAuthenticated
            ? AppConstants.routeDashboard
            : AppConstants.routeLogin;
      }

      return null;
    },
    routes: [
      GoRoute(
        path: AppConstants.routeLogin,
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: AppConstants.routeRegister,
        builder: (context, state) => const RegisterScreen(),
      ),
      GoRoute(
        path: AppConstants.routeDashboard,
        builder: (context, state) => const DashboardScreen(),
      ),
      GoRoute(
        path: '/log/new',
        redirect: (context, state) => AppConstants.routeDashboard,
      ),
      GoRoute(
        path: AppConstants.routeComposePost,
        builder: (context, state) {
          final extra = state.extra as Map<String, dynamic>?;
          return PostEditorScreen(initialData: extra);
        },
      ),
      GoRoute(
        path: '/u/:username',
        builder: (context, state) {
          final username = state.pathParameters['username'] ?? '';
          return ProfileScreen(username: username);
        },
      ),
      GoRoute(
        path: '/p/:slug',
        builder: (context, state) {
          final slug = state.pathParameters['slug'] ?? '';
          return PostReaderScreen(slug: slug);
        },
      ),
    ],
  );
});


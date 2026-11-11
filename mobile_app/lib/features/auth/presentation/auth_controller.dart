import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api_client.dart';
import '../data/auth_repository.dart';
import '../domain/models/auth_state.dart';
import '../domain/models/user.dart';

class AuthNotifier extends StateNotifier<AuthState> {
  final AuthRepository repository;

  AuthNotifier({required this.repository}) : super(AuthState.initial()) {
    // Connect bridge for global session expiration
    AuthStateNotifierBridge.onSessionExpired = () {
      state = AuthState.unauthenticated();
    };
    checkAuthStatus();
  }

  Future<void> checkAuthStatus() async {
    try {
      final user = await repository.getStoredUser();
      if (user != null) {
        state = AuthState.authenticated(user);
      } else {
        state = AuthState.unauthenticated();
      }
    } catch (_) {
      state = AuthState.unauthenticated();
    }
  }

  Future<bool> login({
    required String emailOrUsername,
    required String password,
  }) async {
    state = AuthState.loading(currentUser: state.user);
    try {
      final user = await repository.login(
        emailOrUsername: emailOrUsername,
        password: password,
      );
      state = AuthState.authenticated(user);
      return true;
    } catch (e) {
      final message = e.toString().replaceFirst('Exception: ', '');
      state = AuthState.error(message, currentUser: state.user);
      return false;
    }
  }

  Future<bool> register({
    required String username,
    required String email,
    required String password,
    required String displayName,
  }) async {
    state = AuthState.loading(currentUser: state.user);
    try {
      final user = await repository.register(
        username: username,
        email: email,
        password: password,
        displayName: displayName,
      );
      state = AuthState.authenticated(user);
      return true;
    } catch (e) {
      final message = e.toString().replaceFirst('Exception: ', '');
      state = AuthState.error(message, currentUser: state.user);
      return false;
    }
  }

  Future<void> refreshProfile() async {
    try {
      final user = await repository.getMe();
      state = AuthState.authenticated(user);
    } catch (_) {}
  }

  Future<void> logout() async {
    state = AuthState.loading(currentUser: state.user);
    await repository.logout();
    state = AuthState.unauthenticated();
  }
}

final authStateProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final repository = ref.watch(authRepositoryProvider);
  return AuthNotifier(repository: repository);
});

final currentUserProvider = Provider<User?>((ref) {
  final authState = ref.watch(authStateProvider);
  return authState.user;
});

/// Listenable adapter for go_router refreshListenable
class AuthListenable extends ChangeNotifier {
  AuthListenable(Ref ref) {
    ref.listen<AuthState>(authStateProvider, (previous, next) {
      notifyListeners();
    });
  }
}

final authListenableProvider = Provider<AuthListenable>((ref) {
  return AuthListenable(ref);
});


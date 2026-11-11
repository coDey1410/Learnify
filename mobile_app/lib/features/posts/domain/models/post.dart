import 'package:mobile_app/features/topics/domain/models/topic.dart';

class PostAuthor {
  final String id;
  final String username;
  final String displayName;
  final String? avatarUrl;

  const PostAuthor({
    required this.id,
    required this.username,
    required this.displayName,
    this.avatarUrl,
  });

  factory PostAuthor.fromJson(Map<String, dynamic> json) {
    return PostAuthor(
      id: json['id'] as String? ?? '',
      username: json['username'] as String? ?? '',
      displayName: json['display_name'] as String? ?? '',
      avatarUrl: json['avatar_url'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'username': username,
      'display_name': displayName,
      'avatar_url': avatarUrl,
    };
  }
}

class PostDetail {
  final String id;
  final String userId;
  final String topicId;
  final String? sourceLogId;
  final String slug;
  final String title;
  final String contentMarkdown;
  final bool isPublished;
  final int likesCount;
  final int commentsCount;
  final String publishedDate;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final PostAuthor author;
  final Topic topic;
  final bool isLikedByMe;

  const PostDetail({
    required this.id,
    required this.userId,
    required this.topicId,
    this.sourceLogId,
    required this.slug,
    required this.title,
    required this.contentMarkdown,
    this.isPublished = true,
    this.likesCount = 0,
    this.commentsCount = 0,
    required this.publishedDate,
    this.createdAt,
    this.updatedAt,
    required this.author,
    required this.topic,
    this.isLikedByMe = false,
  });

  factory PostDetail.fromJson(Map<String, dynamic> json) {
    return PostDetail(
      id: json['id'] as String? ?? '',
      userId: json['user_id'] as String? ?? '',
      topicId: json['topic_id'] as String? ?? '',
      sourceLogId: json['source_log_id'] as String?,
      slug: json['slug'] as String? ?? '',
      title: json['title'] as String? ?? '',
      contentMarkdown: json['content_markdown'] as String? ?? '',
      isPublished: json['is_published'] as bool? ?? true,
      likesCount: (json['likes_count'] as num?)?.toInt() ?? 0,
      commentsCount: (json['comments_count'] as num?)?.toInt() ?? 0,
      publishedDate: json['published_date'] as String? ?? '',
      createdAt: json['created_at'] != null
          ? DateTime.tryParse(json['created_at'] as String)
          : null,
      updatedAt: json['updated_at'] != null
          ? DateTime.tryParse(json['updated_at'] as String)
          : null,
      author: PostAuthor.fromJson(
        json['author'] as Map<String, dynamic>? ?? {},
      ),
      topic: Topic.fromJson(
        json['topic'] as Map<String, dynamic>? ?? {},
      ),
      isLikedByMe: json['is_liked_by_me'] as bool? ?? false,
    );
  }

  PostDetail copyWith({
    String? id,
    String? userId,
    String? topicId,
    String? sourceLogId,
    String? slug,
    String? title,
    String? contentMarkdown,
    bool? isPublished,
    int? likesCount,
    int? commentsCount,
    String? publishedDate,
    DateTime? createdAt,
    DateTime? updatedAt,
    PostAuthor? author,
    Topic? topic,
    bool? isLikedByMe,
  }) {
    return PostDetail(
      id: id ?? this.id,
      userId: userId ?? this.userId,
      topicId: topicId ?? this.topicId,
      sourceLogId: sourceLogId ?? this.sourceLogId,
      slug: slug ?? this.slug,
      title: title ?? this.title,
      contentMarkdown: contentMarkdown ?? this.contentMarkdown,
      isPublished: isPublished ?? this.isPublished,
      likesCount: likesCount ?? this.likesCount,
      commentsCount: commentsCount ?? this.commentsCount,
      publishedDate: publishedDate ?? this.publishedDate,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      author: author ?? this.author,
      topic: topic ?? this.topic,
      isLikedByMe: isLikedByMe ?? this.isLikedByMe,
    );
  }
}

class PostListItem {
  final String id;
  final String slug;
  final String title;
  final String contentSnippet;
  final String publishedDate;
  final int likesCount;
  final int commentsCount;
  final Topic topic;
  final PostAuthor author;

  const PostListItem({
    required this.id,
    required this.slug,
    required this.title,
    required this.contentSnippet,
    required this.publishedDate,
    this.likesCount = 0,
    this.commentsCount = 0,
    required this.topic,
    required this.author,
  });

  factory PostListItem.fromJson(Map<String, dynamic> json) {
    return PostListItem(
      id: json['id'] as String? ?? '',
      slug: json['slug'] as String? ?? '',
      title: json['title'] as String? ?? '',
      contentSnippet: json['content_snippet'] as String? ?? '',
      publishedDate: json['published_date'] as String? ?? '',
      likesCount: (json['likes_count'] as num?)?.toInt() ?? 0,
      commentsCount: (json['comments_count'] as num?)?.toInt() ?? 0,
      topic: Topic.fromJson(
        json['topic'] as Map<String, dynamic>? ?? {},
      ),
      author: PostAuthor.fromJson(
        json['author'] as Map<String, dynamic>? ?? {},
      ),
    );
  }
}

class PaginatedPosts {
  final List<PostListItem> items;
  final String? nextCursor;
  final bool hasMore;
  final int? total;

  const PaginatedPosts({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
    this.total,
  });

  factory PaginatedPosts.fromJson(Map<String, dynamic> json) {
    return PaginatedPosts(
      items: (json['items'] as List<dynamic>? ?? [])
          .map((i) => PostListItem.fromJson(i as Map<String, dynamic>))
          .toList(),
      nextCursor: json['next_cursor'] as String?,
      hasMore: json['has_more'] as bool? ?? false,
      total: (json['total'] as num?)?.toInt(),
    );
  }
}

class PostCommentItem {
  final String id;
  final String postId;
  final String userId;
  final String body;
  final DateTime createdAt;
  final PostAuthor author;

  const PostCommentItem({
    required this.id,
    required this.postId,
    required this.userId,
    required this.body,
    required this.createdAt,
    required this.author,
  });

  factory PostCommentItem.fromJson(Map<String, dynamic> json) {
    return PostCommentItem(
      id: json['id'] as String? ?? '',
      postId: json['post_id'] as String? ?? '',
      userId: json['user_id'] as String? ?? '',
      body: json['body'] as String? ?? '',
      createdAt: json['created_at'] != null
          ? DateTime.parse(json['created_at'] as String)
          : DateTime.now(),
      author: PostAuthor.fromJson(
        json['author'] as Map<String, dynamic>? ?? {},
      ),
    );
  }
}

class PaginatedComments {
  final List<PostCommentItem> items;
  final String? nextCursor;
  final bool hasMore;

  const PaginatedComments({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
  });

  factory PaginatedComments.fromJson(Map<String, dynamic> json) {
    return PaginatedComments(
      items: (json['items'] as List<dynamic>? ?? [])
          .map((i) => PostCommentItem.fromJson(i as Map<String, dynamic>))
          .toList(),
      nextCursor: json['next_cursor'] as String?,
      hasMore: json['has_more'] as bool? ?? false,
    );
  }
}

class LikeToggleResult {
  final bool liked;
  final int likesCount;

  const LikeToggleResult({
    required this.liked,
    required this.likesCount,
  });

  factory LikeToggleResult.fromJson(Map<String, dynamic> json) {
    return LikeToggleResult(
      liked: json['liked'] as bool? ?? false,
      likesCount: (json['likes_count'] as num?)?.toInt() ?? 0,
    );
  }
}


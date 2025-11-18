import { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
  FlatList,
  TextInput,
  SafeAreaView,
  Animated,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../App";
import {
  doc,
  onSnapshot,
  collection,
  query,
  orderBy,
  addDoc,
} from "firebase/firestore";
import { db, auth } from "../firebaseConfig";
import ImageViewing from "react-native-image-viewing";

type Props = NativeStackScreenProps<RootStackParamList, "PostDetail">;

type Post = {
  id: string;
  title: string;
  content: string;
  imageUrl?: string | null;
  authorEmail?: string | null;
  createdAt?: any;
};

type Comment = {
  id: string;
  text: string;
  authorEmail?: string | null;
  createdAt?: any;
};

function AnimatedCommentItem({
  item,
  highlight,
}: {
  item: Comment;
  highlight: boolean;
}) {
  const anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (highlight) {
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: false,
      }).start();
    } else {
      anim.setValue(1);
    }
  }, [highlight, anim]);

  if (!highlight) {
    return (
      <View style={styles.commentItem}>
        <Text style={styles.commentAuthor}>{item.authorEmail}</Text>
        <Text style={styles.commentText}>{item.text}</Text>
      </View>
    );
  }

  const bgColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#222222", "#f4f4f4"],
  });
  const authorColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#dddddd", "#666666"],
  });
  const textColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#ffffff", "#111111"],
  });
  const borderColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#555555", "#f4f4f4"],
  });
  const scaleCard = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.97, 1],
  });
  const shadowOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0],
  });

  return (
    <Animated.View
      style={[
        styles.commentItem,
        {
          backgroundColor: bgColor,
          borderColor,
          borderWidth: 1,
          transform: [{ scale: scaleCard }],
          shadowColor: "#000",
          shadowOpacity,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 },
        },
      ]}
    >
      <Animated.Text
        style={[styles.commentAuthor, { color: authorColor }]}
        numberOfLines={1}
      >
        {item.authorEmail}
      </Animated.Text>
      <Animated.Text style={[styles.commentText, { color: textColor }]}>
        {item.text}
      </Animated.Text>
    </Animated.View>
  );
}

export default function PostDetailScreen({ route }: Props) {
  const { postId } = route.params;

  const [post, setPost] = useState<Post | null>(null);
  const [loadingPost, setLoadingPost] = useState(true);

  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);

  const [commentText, setCommentText] = useState("");

  const [imageModalVisible, setImageModalVisible] = useState(false);

  const [highlightedCommentId, setHighlightedCommentId] = useState<
    string | null
  >(null);
  const shouldScrollAndHighlightRef = useRef(false);
  const prevCommentsLengthRef = useRef(0);

  const flatListRef = useRef<FlatList<Comment>>(null);

  useEffect(() => {
    const ref = doc(db, "posts", postId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setPost({
            id: snap.id,
            title: data.title ?? "",
            content: data.content ?? "",
            imageUrl: data.imageUrl ?? null,
            authorEmail: data.authorEmail ?? "",
            createdAt: data.createdAt ?? null,
          });
        }
        setLoadingPost(false);
      },
      () => {
        setLoadingPost(false);
      }
    );

    return () => unsub();
  }, [postId]);

  useEffect(() => {
    const ref = collection(db, "posts", postId, "comments");
    const q = query(ref, orderBy("createdAt", "asc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Comment[] = [];
        snap.forEach((d) => {
          const data = d.data();
          list.push({
            id: d.id,
            text: data.text ?? "",
            authorEmail: data.authorEmail ?? "",
            createdAt: data.createdAt ?? null,
          });
        });
        setComments(list);
        setLoadingComments(false);
      },
      () => {
        setLoadingComments(false);
      }
    );

    return () => unsub();
  }, [postId]);

  const handleContentSizeChange = () => {
    const prevLen = prevCommentsLengthRef.current;
    const currLen = comments.length;

    if (shouldScrollAndHighlightRef.current && currLen > prevLen) {
      const last = comments[currLen - 1];

      requestAnimationFrame(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      });

      setHighlightedCommentId(last.id);
      shouldScrollAndHighlightRef.current = false;

      setTimeout(() => {
        setHighlightedCommentId(null);
      }, 1500);
    }

    prevCommentsLengthRef.current = currLen;
  };

  const handleSendComment = async () => {
    const trimmed = commentText.trim();
    if (!trimmed || !post) return;

    setCommentText("");

    try {
      const ref = collection(db, "posts", postId, "comments");
      shouldScrollAndHighlightRef.current = true;

      await addDoc(ref, {
        text: trimmed,
        authorEmail: auth.currentUser?.email ?? null,
        createdAt: new Date(),
      });
    } catch (e) {
      console.log("[PostDetail] add comment error:", e);
      shouldScrollAndHighlightRef.current = false;
    }
  };

  const renderCommentItem = ({ item }: { item: Comment }) => (
    <AnimatedCommentItem
      item={item}
      highlight={item.id === highlightedCommentId}
    />
  );

  if (loadingPost) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.center}>
        <Text>게시글을 찾을 수 없습니다.</Text>
      </View>
    );
  }

  const openImageModal = () => {
    setImageModalVisible(true);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 110 : 0}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <FlatList
            ref={flatListRef}
            data={comments}
            keyExtractor={(item) => item.id}
            renderItem={renderCommentItem}
            ListHeaderComponent={
              <>
                <View style={styles.headerArea}>
                  <Text style={styles.title}>{post.title}</Text>
                  {!!post.authorEmail && (
                    <Text style={styles.author}>{post.authorEmail}</Text>
                  )}
                </View>

                {post.imageUrl ? (
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={openImageModal}
                  >
                    <View style={styles.imageWrapper}>
                      <Image
                        source={{ uri: post.imageUrl }}
                        style={styles.postImage}
                      />
                    </View>
                  </TouchableOpacity>
                ) : null}

                {!!post.content && (
                  <Text style={styles.contentText}>{post.content}</Text>
                )}

                <View style={styles.commentsHeader}>
                  <Text style={styles.commentsTitle}>댓글</Text>
                </View>

                {loadingComments && (
                  <ActivityIndicator
                    style={{ marginBottom: 8 }}
                    size="small"
                  />
                )}
              </>
            }
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: 80,
            }}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={handleContentSizeChange}
          />

          <View style={styles.commentInputBar}>
            <TextInput
              style={styles.commentInput}
              placeholder="댓글을 입력해주세요."
              placeholderTextColor="#aaa"
              value={commentText}
              onChangeText={setCommentText}
              multiline
              returnKeyType="send"
              onSubmitEditing={handleSendComment}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                !commentText.trim() && styles.sendButtonDisabled,
              ]}
              onPress={handleSendComment}
              disabled={!commentText.trim()}
              activeOpacity={0.8}
            >
              <Text style={styles.sendButtonText}>입력</Text>
            </TouchableOpacity>
          </View>
        </View>

        {post.imageUrl && (
          <ImageViewing
            images={[{ uri: post.imageUrl }]}
            imageIndex={0}
            visible={imageModalVisible}
            onRequestClose={() => setImageModalVisible(false)}
            backgroundColor="black"
          />
        )}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  headerArea: {
    marginTop: 8,
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
  },
  author: {
    fontSize: 14,
    color: "#666",
  },
  imageWrapper: {
    width: "100%",
    aspectRatio: 3 / 4,
    backgroundColor: "#000",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 12,
  },
  postImage: {
    width: "100%",
    height: "100%",
    resizeMode: "contain",
  },
  contentText: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  commentsHeader: {
    marginTop: 4,
    marginBottom: 8,
  },
  commentsTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  commentItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#f4f4f4",
    borderRadius: 12,
    marginBottom: 8,
  },
  commentAuthor: {
    fontSize: 13,
    color: "#666",
    marginBottom: 2,
  },
  commentText: {
    fontSize: 15,
    color: "#111",
  },
  commentInputBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    backgroundColor: "#ffffff",
  },
  commentInput: {
    flex: 1,
    minHeight: 30,
    maxHeight: 100,
    borderRadius: 20,
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
  },
  sendButton: {
    marginLeft: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#007bff",
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
  sendButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});
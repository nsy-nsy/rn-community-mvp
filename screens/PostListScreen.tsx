import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../App";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebaseConfig";

type Props = NativeStackScreenProps<RootStackParamList, "PostList">;

type Post = {
  id: string;
  title: string;
  content: string;
  imageUrl?: string | null;
  authorEmail?: string | null;
  createdAt?: any;
};

export default function PostListScreen({ navigation }: Props) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, "posts"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: Post[] = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as any),
        }));
        setPosts(list);
        setLoading(false);
      },
      (error) => {
        console.log("[PostList] onSnapshot error:", error);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      const q = query(
        collection(db, "posts"),
        orderBy("createdAt", "desc")
      );
      const snapshot = await getDocs(q);
      const list: Post[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as any),
      }));
      setPosts(list);
    } catch (e) {
      console.log("[PostList] refresh error:", e);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const renderItem = ({ item }: { item: Post }) => {
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("PostDetail", { postId: item.id })}
        activeOpacity={0.8}
      >
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.thumbnail} />
        ) : (
          <View style={styles.thumbnailPlaceholder}>
            <Text style={styles.thumbnailPlaceholderText}>No Image</Text>
          </View>
        )}

        <View style={styles.cardTextWrapper}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title || "(제목 없음)"}
          </Text>
          <Text style={styles.cardMeta} numberOfLines={1}>
            {item.authorEmail || "Unknown"}{" "}
            {item.createdAt?.toDate
              ? `· ${item.createdAt.toDate().toLocaleString()}`
              : ""}
          </Text>
          <Text style={styles.cardContent} numberOfLines={2}>
            {item.content || ""}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {posts.length === 0 ? (
        <View style={styles.emptyWrapper}>
          <Text style={styles.emptyText}>아직 작성된 게시글이 없습니다.</Text>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("NewPost")}
        activeOpacity={0.9}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f7",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    color: "#999",
    fontSize: 14,
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: "#eee",
  },
  thumbnailPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: "#e0e0e0",
    justifyContent: "center",
    alignItems: "center",
  },
  thumbnailPlaceholderText: {
    fontSize: 12,
    color: "#777",
  },
  cardTextWrapper: {
    flex: 1,
    marginLeft: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  cardMeta: {
    fontSize: 12,
    color: "#888",
    marginBottom: 4,
  },
  cardContent: {
    fontSize: 14,
    color: "#444",
  },
  fab: {
    position: "absolute",
    bottom: 32,
    left: 32,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#1976D2",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  fabText: {
    color: "#fff",
    fontSize: 32,
    lineHeight: 36,
  },
});
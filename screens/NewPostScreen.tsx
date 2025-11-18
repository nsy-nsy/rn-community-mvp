import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Keyboard,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../App";

import { auth, db, storage } from "../firebaseConfig";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

type Props = NativeStackScreenProps<RootStackParamList, "NewPost">;

export default function NewPostScreen({ navigation }: Props) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const { status } =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("권한 필요", "사진을 선택하려면 앨범 권한이 필요합니다.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handlePost = async () => {
    if (!title.trim() && !content.trim() && !imageUri) {
      Alert.alert("알림", "제목, 내용 또는 이미지를 하나 이상 입력해주세요.");
      return;
    }

    Keyboard.dismiss();
    setLoading(true);

    let downloadURL: string | null = null;

    try {
      if (imageUri) {
        console.log("[NewPost] 이미지 업로드 시작");
        const response = await fetch(imageUri);
        const blob = await response.blob();

        const uid = auth.currentUser?.uid ?? "anonymous";
        const imageRef = ref(storage, `posts/${uid}/${Date.now()}.jpg`);

        await uploadBytes(imageRef, blob);
        downloadURL = await getDownloadURL(imageRef);
        console.log("[NewPost] 이미지 URL:", downloadURL);
      }
    } catch (e: any) {
      console.log("[NewPost] 이미지 업로드 오류:", e);
      setLoading(false);
      Alert.alert(
        "오류",
        e?.message ?? "이미지 업로드 중 문제가 발생했습니다. 다시 시도해주세요."
      );
      return;
    }

    try {
      console.log("[NewPost] Firestore 저장 시도");
      addDoc(collection(db, "posts"), {
        title: title.trim(),
        content: content.trim(),
        imageUrl: downloadURL,
        authorId: auth.currentUser?.uid ?? null,
        authorEmail: auth.currentUser?.email ?? null,
        createdAt: serverTimestamp(),
      })
        .then(() => {
          console.log("[NewPost] Firestore 저장 완료");
        })
        .catch((e) => {
          console.log("[NewPost] Firestore 저장 오류:", e);
        });
    } catch (e: any) {
      console.log("[NewPost] Firestore 호출 오류:", e);
    }

    setLoading(false);
    setTitle("");
    setContent("");
    setImageUri(null);

    Alert.alert("완료", "게시글이 등록되었습니다.", [
      {
        text: "확인",
        onPress: () => {
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <TextInput
          style={styles.titleInput}
          placeholder="제목을 입력하세요"
          placeholderTextColor="#aaa"
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={styles.contentInput}
          placeholder="내용을 입력하세요"
          placeholderTextColor="#aaa"
          value={content}
          onChangeText={setContent}
          multiline
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={styles.pickButton}
          onPress={pickImage}
          activeOpacity={0.8}
        >
          <Text style={styles.pickButtonText}>이미지 선택..</Text>
        </TouchableOpacity>

        <View style={styles.imagePreview}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.image} />
          ) : (
            <Text style={styles.imagePlaceholderText}>
              선택한 이미지가 없습니다.
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.postButton,
            loading && styles.postButtonDisabled,
          ]}
          onPress={handlePost}
          disabled={loading}
          activeOpacity={0.9}
        >
          <Text style={styles.postButtonText}>
            {loading ? "작성중.." : "작성하기"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    backgroundColor: "#ffffff",
  },
  titleInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 12,
    backgroundColor: "#fafafa",
  },
  contentInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    minHeight: 140,
    backgroundColor: "#fafafa",
    marginBottom: 16,
  },
  pickButton: {
    alignSelf: "center",
    marginBottom: 12,
  },
  pickButtonText: {
    color: "#007bff",
    fontSize: 16,
    fontWeight: "500",
  },
  imagePreview: {
    height: 220,
    borderRadius: 12,
    backgroundColor: "#f3f3f3",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    marginBottom: 20,
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imagePlaceholderText: {
    color: "#999",
    fontSize: 13,
  },
  postButton: {
    alignSelf: "center",
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: "#007bff",
  },
  postButtonDisabled: {
    opacity: 0.6,
  },
  postButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
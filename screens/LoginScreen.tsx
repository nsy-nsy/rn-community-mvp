import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Keyboard,
} from "react-native";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebaseConfig";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../App";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;
type Step = "email" | "password";

export default function LoginScreen({ navigation }: Props) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [focusedInput, setFocusedInput] = useState<"email" | "password" | null>(
    null
  );

  const handleEmailChange = (text: string) => {
    setEmail(text);
    setError("");
    setStep("email");
    setPassword("");
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
  };

  const onCheckEmail = () => {
    const trimmed = email.trim();

    if (!trimmed) {
      setError("이메일을 입력해주세요.");
      return;
    }
    if (!trimmed.includes("@") || !trimmed.includes(".")) {
      setError("이메일 형식이 올바르지 않습니다.");
      return;
    }

    Keyboard.dismiss();
    setError("");
    setStep("password");
  };

  const onLogin = async () => {
    if (!email || !password) return;

    try {
      setLoggingIn(true);
      Keyboard.dismiss();

      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e: any) {
      console.log(e);
      if (e.code === "auth/wrong-password") {
        Alert.alert("로그인 실패", "비밀번호가 올바르지 않습니다.");
      } else if (e.code === "auth/user-not-found") {
        Alert.alert("로그인 실패", "등록되지 않은 사용자입니다.");
      } else {
        Alert.alert("로그인 오류", e.message ?? "알 수 없는 오류가 발생했습니다.");
      }
    } finally {
      setLoggingIn(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>로그인</Text>

      <TextInput
        style={[
          styles.input,
          focusedInput === "email" && styles.inputFocused,
        ]}
        placeholder="E-mail"
        placeholderTextColor="#aaa"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={handleEmailChange}
        onFocus={() => setFocusedInput("email")}
        onBlur={() => setFocusedInput(null)}
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {step === "email" && (
        <>
          <View style={styles.buttonWrapper}>
            <Button title="다음" onPress={onCheckEmail} />
          </View>

          {email.trim().length === 0 && (
            <View style={styles.footer}>
              <Text>아직 계정이 없으신가요?</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate("Register")}
              >
                <Text style={styles.link}>회원가입</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}

      {step === "password" && (
        <>
          <TextInput
            style={[
              styles.input,
              focusedInput === "password" && styles.inputFocused,
            ]}
            placeholder="Password"
            placeholderTextColor="#aaa"
            secureTextEntry
            value={password}
            onChangeText={handlePasswordChange}
            onFocus={() => setFocusedInput("password")}
            onBlur={() => setFocusedInput(null)}
          />

          <View style={styles.buttonWrapper}>
            <Button
              title={loggingIn ? "로그인 중..." : "로그인"}
              onPress={onLogin}
              disabled={loggingIn || password.length === 0}
            />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 32,
    textAlign: "center",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: "#fff",
    fontSize: 16,
    marginBottom: 8,
  },
  inputFocused: {
    borderColor: "#007bff",
    borderWidth: 2,
    backgroundColor: "#ffffff",
  },
  errorText: {
    color: "red",
    marginBottom: 8,
    marginLeft: 4,
    fontSize: 12,
  },
  buttonWrapper: {
    marginTop: 8,
    marginBottom: 8,
  },
  footer: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "center",
  },
  link: {
    color: "#007bff",
    marginLeft: 4,
  },
});
import {
  View, TextInput, TouchableOpacity, Text,
  StyleSheet, StatusBar, Alert, ActivityIndicator
} from "react-native";
import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";

export default function LoginScreen({ registeredJustNow = false }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(registeredJustNow);

  const login = async () => {
    if (!email || !password) {
      Alert.alert("Missing Fields", "Please enter email and password.");
      return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.replace("/users");
    } catch (err) {
      if (err.code === "auth/user-not-found") {
        Alert.alert(
          "Not Registered",
          "No account found. Please register first.",
          [{ text: "Register", onPress: () => router.push("/register") }]
        );
      } else {
        Alert.alert("Error", err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" />
      <View style={[s.orb, { width: 240, height: 240, top: -80, left: -60, backgroundColor: "#FF8C00" }]} />
      <View style={[s.orb, { width: 160, height: 160, bottom: -30, right: -30, backgroundColor: "#FF3300" }]} />

      <BlurView intensity={20} tint="dark" style={s.card}>
        <Text style={s.title}>Welcome Back 👋</Text>
        <Text style={s.sub}>Sign in to continue chatting</Text>

        {/* Success toast after register */}
        {showSuccess && (
          <View style={s.toast}>
            <Text style={s.toastText}>✅  Registration successful! Please login.</Text>
          </View>
        )}

        {[
          { label: "Email", value: email, setter: setEmail, placeholder: "you@example.com", secure: false },
          { label: "Password", value: password, setter: setPassword, placeholder: "••••••••", secure: true },
        ].map(({ label, value, setter, placeholder, secure }) => (
          <View key={label} style={s.fieldWrap}>
            <Text style={s.label}>{label}</Text>
            <TextInput
              style={s.input}
              value={value}
              onChangeText={setter}
              placeholder={placeholder}
              placeholderTextColor="rgba(255,255,255,0.3)"
              secureTextEntry={secure}
              autoCapitalize="none"
            />
          </View>
        ))}

        <TouchableOpacity style={{ alignSelf: "flex-end", marginBottom: 4 }}>
          <Text style={s.forgot}>Forgot password?</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={login} disabled={loading} style={{ marginTop: 12 }}>
          <LinearGradient colors={["#FF8C00", "#FF4500"]} style={s.btnPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.btnText}>Login →</Text>
            }
          </LinearGradient>
        </TouchableOpacity>

        <View style={s.divider}>
          <View style={s.divLine} />
          <Text style={s.divText}>New here?</Text>
          <View style={s.divLine} />
        </View>

        <TouchableOpacity onPress={() => router.push("/register")} style={s.btnSecondary}>
          <Text style={s.btnSecText}>Create an Account</Text>
        </TouchableOpacity>
      </BlurView>
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1, backgroundColor: "#0a0a0a",
    justifyContent: "center", alignItems: "center", padding: 20,
  },
  orb: { position: "absolute", borderRadius: 999, opacity: 0.35 },
  card: {
    width: "100%", borderRadius: 24, padding: 28,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
    overflow: "hidden", backgroundColor: "rgba(255,255,255,0.05)",
  },
  title: { color: "#fff", fontSize: 24, fontWeight: "700", letterSpacing: -0.5 },
  sub: { color: "rgba(255,255,255,0.4)", fontSize: 13, marginBottom: 18, marginTop: 4 },
  toast: {
    backgroundColor: "rgba(34,197,94,0.12)",
    borderWidth: 1, borderColor: "rgba(34,197,94,0.3)",
    borderRadius: 12, padding: 10, marginBottom: 16,
  },
  toastText: { color: "#4ade80", fontSize: 12, fontWeight: "500" },
  fieldWrap: { marginBottom: 12 },
  label: {
    color: "rgba(255,255,255,0.45)", fontSize: 10,
    fontWeight: "600", textTransform: "uppercase",
    letterSpacing: 0.8, marginBottom: 6,
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 12, padding: 12, color: "#fff", fontSize: 14,
  },
  forgot: { color: "#FF8C00", fontSize: 11, fontWeight: "600" },
  btnPrimary: { borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  btnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  divider: { flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 16 },
  divLine: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.1)" },
  divText: { color: "rgba(255,255,255,0.3)", fontSize: 11 },
  btnSecondary: {
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 14, paddingVertical: 13,
    alignItems: "center", backgroundColor: "rgba(255,255,255,0.05)",
  },
  btnSecText: { color: "rgba(255,255,255,0.6)", fontSize: 14 },
});



import {
  View, TextInput, TouchableOpacity, Text,
  StyleSheet, Image, StatusBar, Alert, ActivityIndicator
} from "react-native";
import { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";

export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });
    if (!result.canceled) setImage(result.assets[0].uri);
  };

  const register = async () => {
    if (!name || !email || !password) {
      Alert.alert("Missing Fields", "Please fill in all fields.");
      return;
    }
    setLoading(true);
    try {
      const user = await createUserWithEmailAndPassword(auth, email, password);
      let imageUrl = "";

      if (image) {
        const storage = getStorage();
        const response = await fetch(image);
        const blob = await response.blob();
        const storageRef = ref(storage, "profile/" + user.user.uid);
        await uploadBytes(storageRef, blob);
        imageUrl = await getDownloadURL(storageRef);
      }

      await setDoc(doc(db, "users", user.user.uid), {
        name, email,
        uid: user.user.uid,
        photo: imageUrl,
        online: false,
        lastSeen: null,
      });

      Alert.alert("🎉 Success!", "Registration successful!", [
        { text: "Login Now", onPress: () => router.replace("/login") },
      ]);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" />
      {/* Background orbs */}
      <View style={[s.orb, { width: 220, height: 220, top: -60, right: -60, backgroundColor: "#FF6600" }]} />
      <View style={[s.orb, { width: 180, height: 180, bottom: -40, left: -40, backgroundColor: "#FF2200" }]} />

      <BlurView intensity={20} tint="dark" style={s.card}>
        <Text style={s.title}>Create Account</Text>
        <Text style={s.sub}>Join us — it only takes a moment</Text>

        {/* Avatar picker */}
        <TouchableOpacity onPress={pickImage} style={s.avatarWrap}>
          {image ? (
            <Image source={{ uri: image }} style={s.avatarImg} />
          ) : (
            <View style={s.avatarPlaceholder}>
              <Text style={s.avatarInitial}>{name?.charAt(0)?.toUpperCase() || "+"}</Text>
            </View>
          )}
          <View style={s.avatarBadge}>
            <Text style={s.avatarBadgeText}>📷</Text>
          </View>
        </TouchableOpacity>
        <Text style={s.uploadLabel}>Upload Photo</Text>

        {/* Inputs */}
        {[
          { label: "Full Name", value: name, setter: setName, placeholder: "Your name", secure: false },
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

        {/* Register button */}
        <TouchableOpacity onPress={register} disabled={loading} style={{ marginTop: 20 }}>
          <LinearGradient colors={["#FF8C00", "#FF4500"]} style={s.btnPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.btnText}>Register →</Text>
            }
          </LinearGradient>
        </TouchableOpacity>

        {/* Divider */}
        <View style={s.divider}>
          <View style={s.divLine} />
          <Text style={s.divText}>Already have an account?</Text>
          <View style={s.divLine} />
        </View>

        <TouchableOpacity onPress={() => router.push("/login")} style={s.btnSecondary}>
          <Text style={s.btnSecText}>Sign In</Text>
        </TouchableOpacity>
      </BlurView>
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0a0a0a",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  orb: {
    position: "absolute",
    borderRadius: 999,
    opacity: 0.35,
  },
  card: {
    width: "100%",
    borderRadius: 24,
    padding: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  title: { color: "#fff", fontSize: 24, fontWeight: "700", letterSpacing: -0.5 },
  sub: { color: "rgba(255,255,255,0.4)", fontSize: 13, marginBottom: 22, marginTop: 4 },
  avatarWrap: {
    width: 80, height: 80,
    borderRadius: 40,
    alignSelf: "center",
    marginBottom: 4,
    position: "relative",
  },
  avatarImg: { width: 80, height: 80, borderRadius: 40 },
  avatarPlaceholder: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 2, borderColor: "rgba(255,140,0,0.5)",
    borderStyle: "dashed",
    justifyContent: "center", alignItems: "center",
  },
  avatarInitial: { color: "#FF8C00", fontSize: 28, fontWeight: "700" },
  avatarBadge: {
    position: "absolute", bottom: 0, right: 0,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: "#FF8C00",
    justifyContent: "center", alignItems: "center",
  },
  avatarBadgeText: { fontSize: 12 },
  uploadLabel: { color: "rgba(255,255,255,0.35)", fontSize: 11, textAlign: "center", marginBottom: 18 },
  fieldWrap: { marginBottom: 12 },
  label: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 10, fontWeight: "600",
    textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6,
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 12, padding: 12,
    color: "#fff", fontSize: 14,
  },
  btnPrimary: {
    borderRadius: 14, paddingVertical: 15,
    alignItems: "center",
  },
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
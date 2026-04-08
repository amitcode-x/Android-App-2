import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Pressable,
  Animated,
} from "react-native";
import { useEffect, useState, useRef } from "react";
import { db, auth } from "../firebase";
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  doc,
  updateDoc,
  setDoc,
  getDoc,
  increment,
} from "firebase/firestore";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";

// ─── helpers ────────────────────────────────────────────────────────────────
const GRADIENTS = [
  ["#FF8C00", "#FF4500"],
  ["#7c3aed", "#4f46e5"],
  ["#0ea5e9", "#2563eb"],
  ["#10b981", "#059669"],
  ["#f59e0b", "#d97706"],
];
const getGrad = (name) =>
  GRADIENTS[(name?.charCodeAt(0) || 0) % GRADIENTS.length];

function formatTime(ts) {
  if (!ts?.toDate) return "";
  return new Date(ts.toDate()).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatLastSeen(ts) {
  if (!ts?.toDate) return "";
  return (
    "last seen " +
    new Date(ts.toDate()).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })
  );
}

// ─── component ──────────────────────────────────────────────────────────────
export default function ChatScreen() {
  const params = useLocalSearchParams();
  const { uid = "", name = "", photo = "" } = params;

  const navigation = useNavigation();
  const router = useRouter();

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [userStatus, setUserStatus] = useState(null);
  const [isTyping, setIsTyping] = useState(false);

  const flatListRef = useRef();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const chatId =
    auth.currentUser.uid > uid
      ? auth.currentUser.uid + uid
      : uid + auth.currentUser.uid;

  // ── online/offline ────────────────────────────────────────────────────────
  useEffect(() => {
    const userRef = doc(db, "users", auth.currentUser.uid);
    setDoc(userRef, { online: true, lastSeen: serverTimestamp() }, { merge: true });
    return () =>
      setDoc(userRef, { online: false, lastSeen: serverTimestamp() }, { merge: true });
  }, []);

  // ── other user status ─────────────────────────────────────────────────────
  useEffect(() => {
    return onSnapshot(doc(db, "users", uid), (snap) =>
      setUserStatus(snap.data())
    );
  }, []);

  // ── custom header ─────────────────────────────────────────────────────────
  useEffect(() => {
    const colors = getGrad(name);
    navigation.setOptions({
      headerStyle: { backgroundColor: "#080810" },
      headerTintColor: "#FF8C00",
      headerBackVisible: false,
      headerLeft: () => (
        <TouchableOpacity onPress={() => router.back()} style={{ paddingRight: 6 }}>
          <Text style={{ color: "#FF8C00", fontSize: 22 }}>‹</Text>
        </TouchableOpacity>
      ),
      headerTitle: () => (
        <TouchableOpacity
          activeOpacity={0.8}
          style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
        >
          {/* Avatar with online ring */}
          <View style={{ position: "relative" }}>
            {photo ? (
              <Image
                source={{ uri: photo }}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  borderWidth: 2,
                  borderColor: "rgba(255,140,0,0.4)",
                }}
              />
            ) : (
              <LinearGradient
                colors={colors}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  justifyContent: "center",
                  alignItems: "center",
                  borderWidth: 2,
                  borderColor: "rgba(255,140,0,0.35)",
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>
                  {name?.charAt(0)?.toUpperCase()}
                </Text>
              </LinearGradient>
            )}
            {/* Outer glow ring when online */}
            {userStatus?.online && (
              <View style={s.onlineRing} />
            )}
            <View
              style={[
                s.onlineDot,
                { backgroundColor: userStatus?.online ? "#4ade80" : "#6b7280" },
              ]}
            />
          </View>

          {/* Name + status */}
          <View>
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15, letterSpacing: -0.3 }}>
              {name}
            </Text>
            <Text
              style={{
                fontSize: 11,
                color: isTyping
                  ? "#FF8C00"
                  : userStatus?.online
                  ? "#4ade80"
                  : "rgba(255,255,255,0.35)",
                marginTop: 1,
              }}
            >
              {isTyping
                ? "typing..."
                : userStatus?.online
                ? "● online"
                : formatLastSeen(userStatus?.lastSeen)}
            </Text>
          </View>
        </TouchableOpacity>
      ),
      // Call / Video buttons
      headerRight: () => (
        <View style={{ flexDirection: "row", gap: 16, paddingRight: 4 }}>
          <TouchableOpacity>
            <Text style={{ fontSize: 18, color: "rgba(255,255,255,0.5)" }}>📞</Text>
          </TouchableOpacity>
          <TouchableOpacity>
            <Text style={{ fontSize: 18, color: "rgba(255,255,255,0.5)" }}>📹</Text>
          </TouchableOpacity>
        </View>
      ),
    });
  }, [userStatus, isTyping]);

  // ── messages listener ─────────────────────────────────────────────────────
  useEffect(() => {
    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("createdAt", "asc")
    );
    return onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setTimeout(
        () => flatListRef.current?.scrollToEnd({ animated: true }),
        100
      );
    });
  }, []);

  // ── mark seen ─────────────────────────────────────────────────────────────
  useEffect(() => {
    messages.forEach((msg) => {
      if (msg.sender !== auth.currentUser.uid && !msg.seen) {
        updateDoc(doc(db, "chats", chatId, "messages", msg.id), {
          seen: true,
        });
      }
    });
  }, [messages]);

  // ── typing handler ────────────────────────────────────────────────────────
  const handleTyping = async (text) => {
    setMessage(text);
    await setDoc(doc(db, "chats", chatId), {}, { merge: true });
    await updateDoc(doc(db, "chats", chatId), {
      typing: text ? auth.currentUser.uid : null,
    });
  };

  // ── typing listener ───────────────────────────────────────────────────────
  useEffect(() => {
    return onSnapshot(doc(db, "chats", chatId), (snap) => {
      setIsTyping(snap.data()?.typing === uid);
    });
  }, []);

  // ── send message ──────────────────────────────────────────────────────────
  const sendMessage = async () => {
    const trimmed = message.trim();
    if (!trimmed) return;

    // Button pulse animation
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.88, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();

    setMessage("");

    await setDoc(
      doc(db, "chats", chatId),
      { createdAt: serverTimestamp() },
      { merge: true }
    );

    await addDoc(collection(db, "chats", chatId, "messages"), {
      text: trimmed,
      sender: auth.currentUser.uid,
      seen: false,
      createdAt: serverTimestamp(),
    });

    // unread count
    await setDoc(
      doc(db, "chats", chatId),
      { [uid]: increment(1) },
      { merge: true }
    );

    // clear typing
    await updateDoc(doc(db, "chats", chatId), { typing: null });

    // push notification
    const userDoc = await getDoc(doc(db, "users", uid));
    const pushToken = userDoc.data()?.pushToken;
    if (pushToken) {
      fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: pushToken,
          title: name,
          body: trimmed,
          sound: "default",
          priority: "high",
          data: {
            uid: auth.currentUser.uid,
            name: auth.currentUser.displayName || "User",
            photo: "",
            chatId,
          },
        }),
      });
    }
  };

  // ── render bubble ─────────────────────────────────────────────────────────
  const renderItem = ({ item, index }) => {
    const isMe = item.sender === auth.currentUser.uid;
    const time = formatTime(item.createdAt);

    // show avatar only on last consecutive message from them
    const nextMsg = messages[index + 1];
    const showAvatar = !isMe && (!nextMsg || nextMsg.sender === auth.currentUser.uid);

    return (
      <Pressable>
        <View style={[s.msgRow, isMe ? s.msgMe : s.msgThem]}>
          {/* Other user mini avatar */}
          {!isMe && (
            <View style={{ width: 28, alignItems: "center", alignSelf: "flex-end", marginBottom: 2 }}>
              {showAvatar ? (
                photo ? (
                  <Image source={{ uri: photo }} style={s.avSm} />
                ) : (
                  <LinearGradient colors={getGrad(name)} style={s.avSm}>
                    <Text style={{ color: "#fff", fontSize: 10, fontWeight: "700" }}>
                      {name?.charAt(0)?.toUpperCase()}
                    </Text>
                  </LinearGradient>
                )
              ) : (
                <View style={{ width: 28 }} />
              )}
            </View>
          )}

          {/* Bubble */}
          {isMe ? (
            <LinearGradient
              colors={["rgba(255,140,0,0.92)", "rgba(255,65,0,0.88)"]}
              style={s.bubbleMe}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={s.textMe}>{item.text}</Text>
              <View style={s.meta}>
                <Text style={s.metaTime}>{time}</Text>
                <Text style={[s.tick, item.seen && s.tickSeen]}>
                  {item.seen ? "✓✓" : "✓"}
                </Text>
              </View>
            </LinearGradient>
          ) : (
            <BlurView intensity={18} tint="dark" style={s.bubbleThem}>
              <Text style={s.textThem}>{item.text}</Text>
              <View style={s.meta}>
                <Text style={s.metaTime}>{time}</Text>
              </View>
            </BlurView>
          )}
        </View>
      </Pressable>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#080810" />

      {/* Background orbs */}
      <View style={[s.orb, { width: 280, height: 280, top: -80, right: -80, backgroundColor: "#FF5500" }]} />
      <View style={[s.orb, { width: 220, height: 220, top: 200, left: -80, backgroundColor: "#7c3aed" }]} />
      <View style={[s.orb, { width: 200, height: 200, bottom: 60, right: -60, backgroundColor: "#0ea5e9" }]} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={90}
      >
        {/* Message list */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, paddingBottom: 10 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={s.datePill}>
              <Text style={s.datePillText}>Today</Text>
            </View>
          }
        />

        {/* Typing indicator */}
        {isTyping && (
          <View style={s.typingRow}>
            {photo ? (
              <Image source={{ uri: photo }} style={s.avSm} />
            ) : (
              <LinearGradient colors={getGrad(name)} style={s.avSm}>
                <Text style={{ color: "#fff", fontSize: 10, fontWeight: "700" }}>
                  {name?.charAt(0)?.toUpperCase()}
                </Text>
              </LinearGradient>
            )}
            <BlurView intensity={18} tint="dark" style={s.typingBubble}>
              {[0.3, 0.6, 1].map((op, i) => (
                <View key={i} style={[s.typingDot, { opacity: op }]} />
              ))}
            </BlurView>
            <Text style={s.typingLabel}>typing...</Text>
          </View>
        )}

        {/* ── Input bar ── */}
        <BlurView intensity={25} tint="dark" style={s.inputBar}>
          {/* Emoji */}
          <TouchableOpacity style={s.iconBtn}>
            <Text style={s.iconTxt}>😊</Text>
          </TouchableOpacity>

          {/* Text input */}
          <TextInput
            style={s.input}
            placeholder="Type a message..."
            placeholderTextColor="rgba(255,255,255,0.28)"
            value={message}
            onChangeText={handleTyping}
            multiline
            maxLength={500}
          />

          {/* Attach */}
          <TouchableOpacity style={s.iconBtn}>
            <Text style={s.iconTxt}>📎</Text>
          </TouchableOpacity>

          {/* Mic (show when input empty, send when has text) */}
          {message.trim().length === 0 ? (
            <TouchableOpacity style={s.iconBtn}>
              <Text style={s.iconTxt}>🎤</Text>
            </TouchableOpacity>
          ) : (
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <TouchableOpacity onPress={sendMessage} activeOpacity={0.85}>
                <LinearGradient
                  colors={["#FF8C00", "#FF4500"]}
                  style={s.sendBtn}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={{ color: "#fff", fontSize: 16 }}>➤</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          )}
        </BlurView>
      </KeyboardAvoidingView>
    </View>
  );
}

// ─── styles ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080810" },

  // Background orbs
  orb: {
    position: "absolute",
    borderRadius: 999,
    opacity: 0.18,
  },

  // Message rows
  msgRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginVertical: 3,
    gap: 6,
  },
  msgMe: { justifyContent: "flex-end" },
  msgThem: { justifyContent: "flex-start" },

  // Bubbles
  bubbleMe: {
    maxWidth: "72%",
    borderRadius: 18,
    borderBottomRightRadius: 4,
    padding: 10,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "rgba(255,140,0,0.35)",
  },
  bubbleThem: {
    maxWidth: "72%",
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    overflow: "hidden",
    padding: 10,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  textMe: { color: "#fff", fontSize: 14, lineHeight: 20 },
  textThem: { color: "rgba(255,255,255,0.88)", fontSize: 14, lineHeight: 20 },

  // Meta row (time + tick)
  meta: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  metaTime: { color: "rgba(255,255,255,0.38)", fontSize: 10 },
  tick: { color: "rgba(255,255,255,0.35)", fontSize: 11 },
  tickSeen: { color: "#4ade80" },

  // Small avatar (for other person)
  avSm: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  // Online indicators (on header avatar)
  onlineRing: {
    position: "absolute",
    inset: -3,
    top: -3, left: -3, right: -3, bottom: -3,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: "#4ade80",
    opacity: 0.5,
  },
  onlineDot: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#080810",
  },

  // Date pill
  datePill: {
    alignSelf: "center",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 10,
  },
  datePillText: { color: "rgba(255,255,255,0.35)", fontSize: 11 },

  // Typing
  typingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  typingBubble: {
    flexDirection: "row",
    gap: 5,
    alignItems: "center",
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    overflow: "hidden",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  typingDot: {
    width: 7,
    height: 7,
    backgroundColor: "rgba(255,255,255,0.55)",
    borderRadius: 4,
  },
  typingLabel: { color: "rgba(255,140,0,0.7)", fontSize: 11 },

  // Input bar
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    overflow: "hidden",
  },
  iconBtn: { padding: 2 },
  iconTxt: { fontSize: 20 },
  input: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 9,
    color: "#fff",
    fontSize: 14,
    maxHeight: 110,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
  },
});
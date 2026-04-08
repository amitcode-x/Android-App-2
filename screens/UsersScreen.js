import {
  View, Text, FlatList, TouchableOpacity,
  Image, StyleSheet, TextInput, StatusBar, Alert
} from "react-native";
import { useEffect, useState } from "react";
import { db, auth } from "../firebase";
import { collection, onSnapshot } from "firebase/firestore";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { signOut } from "firebase/auth";                  // ← add this
import { doc, setDoc, serverTimestamp } from "firebase/firestore"; // ← add this
import { useNavigation } from "expo-router";

const GRADIENTS = [
  ["#FF8C00", "#FF4500"],
  ["#7c3aed", "#4f46e5"],
  ["#0ea5e9", "#2563eb"],
  ["#10b981", "#059669"],
  ["#f59e0b", "#d97706"],
];
const getGrad = (name) =>
  GRADIENTS[(name?.charCodeAt(0) || 0) % GRADIENTS.length];

export default function UsersScreen() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const router = useRouter();
  const navigation = useNavigation();

  // ── Hide default nav header ──────────────────────────────────────────────
  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, []);

  // ── Fetch users ──────────────────────────────────────────────────────────
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
      const currentUid = auth.currentUser?.uid;
      const list = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .filter((u) => u.uid && u.name && u.uid !== currentUid);
      setUsers(list);
    });
    return unsubscribe;
  }, []);

  // ── Logout handler ───────────────────────────────────────────────────────
  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              // Set user offline before logout
              await setDoc(
                doc(db, "users", auth.currentUser.uid),
                { online: false, lastSeen: serverTimestamp() },
                { merge: true }
              );
              await signOut(auth);
              router.replace("/login");
            } catch (e) {
              Alert.alert("Error", e.message);
            }
          },
        },
      ]
    );
  };

  const filtered = users.filter((u) =>
    u.name?.toLowerCase().includes(search.toLowerCase())
  );

  const openChat = (user) => {
    router.push({
      pathname: "/chat",
      params: { uid: user.uid, name: user.name, photo: user.photo || "" },
    });
  };

  const renderItem = ({ item }) => {
    if (!item?.uid || !item?.name) return null;
    const colors = getGrad(item.name);

    return (
      <TouchableOpacity
        style={s.row}
        onPress={() => openChat(item)}
        activeOpacity={0.7}
      >
        <View style={s.rowLeft}>
          <View style={{ position: "relative" }}>
            {item.photo ? (
              <Image source={{ uri: item.photo }} style={s.avImg} />
            ) : (
              <LinearGradient colors={colors} style={s.avGrad}>
                <Text style={s.avText}>{item.name?.charAt(0).toUpperCase()}</Text>
              </LinearGradient>
            )}
            {item.online && <View style={s.onlineDot} />}
          </View>

          <View style={{ flex: 1 }}>
            <Text style={s.uname} numberOfLines={1}>{item.name}</Text>
            <Text style={s.ulast} numberOfLines={1}>
              {item.online
                ? "online"
                : item.lastSeen
                  ? "last seen " +
                  new Date(item.lastSeen?.toDate?.()).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                  : "offline"}
            </Text>
          </View>
        </View>

        <View style={s.rowRight}>
          {item.unread > 0 && (
            <View style={s.badge}>
              <Text style={s.badgeText}>{item.unread}</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // ── Current user info for header ─────────────────────────────────────────
  const myName = auth.currentUser?.displayName || "You";
  const myColors = getGrad(myName);

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#080810" />

      {/* Background orbs */}
      <View style={[s.orb, { width: 200, height: 200, top: -60, right: -60, backgroundColor: "#FF6600" }]} />
      <View style={[s.orb, { width: 160, height: 160, top: 100, left: -60, backgroundColor: "#7c3aed" }]} />

      {/* ── Custom Header ── */}
      <View style={s.header}>
        {/* Left: avatar + greeting */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <LinearGradient colors={myColors} style={s.myAvatar}>
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>
              {myName?.charAt(0)?.toUpperCase()}
            </Text>
          </LinearGradient>
          <View>
            <Text style={s.headerTitle}>Messages</Text>
            <Text style={s.headerSub}>
              {users.filter((u) => u.online).length} online
            </Text>
          </View>
        </View>

        {/* Right: edit + logout */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          {/* Compose / new chat */}
          <View style={s.iconBtn}>
            <Text style={{ fontSize: 16 }}>✏️</Text>
          </View>

          {/* Logout button */}
          <TouchableOpacity
            onPress={handleLogout}
            activeOpacity={0.8}
            style={s.logoutBtn}
          >
            <Text style={s.logoutIcon}>⏻</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={s.searchWrap}>
        <Text style={s.searchIcon}>🔍</Text>
        <TextInput
          style={s.searchInput}
          placeholder="Search conversations..."
          placeholderTextColor="rgba(255,255,255,0.3)"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <Text style={s.sectionLabel}>Recent</Text>

      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={(item) => item.uid}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={{ alignItems: "center", marginTop: 60 }}>
            <Text style={{ fontSize: 36 }}>💬</Text>
            <Text style={{ color: "rgba(255,255,255,0.3)", marginTop: 10, fontSize: 14 }}>
              No users found
            </Text>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080810" },

  orb: {
    position: "absolute",
    borderRadius: 999,
    opacity: 0.15,
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 52,       // safe area for status bar
    paddingBottom: 14,
  },
  myAvatar: {
    width: 36, height: 36, borderRadius: 18,
    justifyContent: "center", alignItems: "center",
  },
  headerTitle: {
    color: "#fff", fontSize: 20, fontWeight: "700", letterSpacing: -0.5,
  },
  headerSub: { color: "rgba(255,255,255,0.35)", fontSize: 12, marginTop: 1 },

  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,140,0,0.12)",
    borderWidth: 1, borderColor: "rgba(255,140,0,0.25)",
    justifyContent: "center", alignItems: "center",
  },

  // Logout button — red tint
  logoutBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(239,68,68,0.12)",
    borderWidth: 1, borderColor: "rgba(239,68,68,0.3)",
    justifyContent: "center", alignItems: "center",
  },
  logoutIcon: { fontSize: 16 },

  // Search
  searchWrap: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 14, marginHorizontal: 16, marginBottom: 14,
    paddingHorizontal: 12, height: 42,
  },
  searchIcon: { fontSize: 14, marginRight: 8 },
  searchInput: { flex: 1, color: "#fff", fontSize: 13 },

  sectionLabel: {
    color: "rgba(255,255,255,0.3)", fontSize: 10,
    fontWeight: "600", textTransform: "uppercase",
    letterSpacing: 0.8, paddingHorizontal: 16, marginBottom: 4,
  },

  // User row
  row: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", paddingVertical: 11, paddingHorizontal: 16,
    borderBottomWidth: 1, borderColor: "rgba(255,255,255,0.05)",
  },
  rowLeft: { flexDirection: "row", alignItems: "center", flex: 1, gap: 12 },
  rowRight: { alignItems: "flex-end", gap: 4 },

  avImg: { width: 50, height: 50, borderRadius: 25 },
  avGrad: { width: 50, height: 50, borderRadius: 25, justifyContent: "center", alignItems: "center" },
  avText: { color: "#fff", fontSize: 18, fontWeight: "700" },

  onlineDot: {
    position: "absolute", bottom: 1, right: 1,
    width: 13, height: 13, backgroundColor: "#4ade80",
    borderRadius: 7, borderWidth: 2, borderColor: "#080810",
  },

  uname: { color: "#fff", fontSize: 15, fontWeight: "600" },
  ulast: { color: "rgba(255,255,255,0.35)", fontSize: 12, marginTop: 2 },

  badge: {
    backgroundColor: "#FF8C00", borderRadius: 10,
    minWidth: 20, height: 20, paddingHorizontal: 5,
    justifyContent: "center", alignItems: "center",
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
});
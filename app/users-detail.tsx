import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  Share,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useState } from "react";
import { useReceipts, PERSONAL } from "@/lib/receipt-context";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";

const USER_COLORS = [
  "#E53935", "#3B82F6", "#22C55E", "#F59E0B", "#8B5CF6",
  "#EC4899", "#F97316", "#06B6D4", "#6366F1",
];

export default function UsersDetailScreen() {
  const insets = useSafeAreaInsets();
  const {
    receipts, registeredUsers, removeRegisteredUser,
    inviteCodes, generateInviteCode, removeInviteCode,
  } = useReceipts();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const [isEditing, setIsEditing] = useState(false);

  const allUsers = [
    ...PERSONAL.map((name, i) => ({
      id: `staff-${i}`,
      name,
      email: "",
      type: "staff" as const,
      joinedDate: "",
    })),
    ...registeredUsers.map((u) => ({
      ...u,
      type: "registered" as const,
    })),
  ];

  const hasActiveCode = inviteCodes.some((c) => !c.used);

  const generateWithRole = async (role: "admin" | "staff") => {
    const code = await generateInviteCode(role);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const roleLabel = role === "admin" ? "Admin" : "Anställd";
    Alert.alert(
      "Inbjudningskod skapad",
      `Kod: ${code}\nRoll: ${roleLabel}\n\nDela denna kod med den nya användaren.`,
      [
        { text: "OK" },
        {
          text: "Dela",
          onPress: async () => {
            try {
              await Share.share({ message: `Inbjudningskod till Fryshuset Staff: ${code} (${roleLabel})` });
            } catch {}
          },
        },
      ]
    );
  };

  const handleGenerateCode = () => {
    if (hasActiveCode) {
      Alert.alert("Aktiv kod finns", "Ta bort den aktiva koden innan du genererar en ny.");
      return;
    }
    Alert.alert(
      "Välj roll",
      "Vilken typ av inbjudningskod vill du skapa?",
      [
        { text: "Avbryt", style: "cancel" },
        { text: "Anställd", onPress: () => generateWithRole("staff") },
        { text: "Admin", onPress: () => generateWithRole("admin") },
      ]
    );
  };

  const handleRemoveCode = (code: string) => {
    Alert.alert(
      "Ta bort kod",
      `Vill du ta bort inbjudningskoden "${code}"?`,
      [
        { text: "Avbryt", style: "cancel" },
        {
          text: "Ta bort",
          style: "destructive",
          onPress: async () => {
            await removeInviteCode(code);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  };

  const handleRemoveUser = (user: { id: string; name: string; type: string }) => {
    if (user.type === "staff") {
      Alert.alert("Kan inte ta bort", "Grundpersonal kan inte tas bort.");
      return;
    }
    Alert.alert(
      "Ta bort användare",
      `Vill du ta bort "${user.name}"?`,
      [
        { text: "Avbryt", style: "cancel" },
        {
          text: "Ta bort",
          style: "destructive",
          onPress: async () => {
            await removeRegisteredUser(user.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  };

  const getColor = (index: number) => USER_COLORS[index % USER_COLORS.length];

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 12 + webTopInset }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.light.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Användare</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          style={[styles.inviteCard, hasActiveCode && { opacity: 0.5 }]}
          onPress={handleGenerateCode}
        >
          <View style={styles.inviteIcon}>
            <Ionicons name="mail-open" size={22} color={Colors.light.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.inviteTitle}>Bjud in ny användare</Text>
            <Text style={styles.inviteDesc}>
              {hasActiveCode ? "Ta bort aktiv kod först" : "Generera en inbjudningskod"}
            </Text>
          </View>
          <Ionicons name="add-circle" size={24} color={hasActiveCode ? "#D1D5DB" : Colors.light.primary} />
        </Pressable>

        {inviteCodes.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>INBJUDNINGSKODER</Text>
            <View style={styles.codesCard}>
              {inviteCodes.map((c, i) => (
                <View key={c.code}>
                  {i > 0 && <View style={styles.divider} />}
                  <View style={styles.codeRow}>
                    <View style={[styles.codeDot, { backgroundColor: c.used ? "#D1D5DB" : Colors.light.success }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.codeText, c.used && styles.codeUsed]}>{c.code}</Text>
                      <Text style={styles.codeMeta}>
                        {c.role === "admin" ? "Admin" : "Anställd"} · {new Date(c.createdAt).toLocaleDateString("sv-SE")}
                        {c.usedBy ? ` · ${c.usedBy}` : ""}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, c.used && styles.statusBadgeUsed]}>
                      <Text style={[styles.statusText, c.used && styles.statusTextUsed]}>
                        {c.used ? "Använd" : "Aktiv"}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handleRemoveCode(c.code)}
                      hitSlop={8}
                      style={styles.codeDeleteBtn}
                    >
                      <Ionicons name="close-circle" size={18} color="#D1D5DB" />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionLabel}>ALLA ANVÄNDARE ({allUsers.length})</Text>
          <Pressable onPress={() => setIsEditing(!isEditing)} style={styles.editBtn}>
            <Ionicons name={isEditing ? "checkmark" : "create-outline"} size={14} color="#FFF" />
            <Text style={styles.editBtnText}>{isEditing ? "Klar" : "Redigera"}</Text>
          </Pressable>
        </View>

        {allUsers.map((user, idx) => {
          const receiptCount = receipts.filter((r) => r.person === user.name).length;
          const color = getColor(idx);

          return (
            <View key={user.id} style={styles.userCard}>
              {isEditing && (
                <Pressable
                  onPress={() => handleRemoveUser(user)}
                  style={styles.deleteCircle}
                >
                  <Ionicons name="remove-circle" size={22} color={Colors.light.error} />
                </Pressable>
              )}
              <View style={[styles.avatar, { backgroundColor: color + "15" }]}>
                <Text style={[styles.avatarText, { color }]}>{user.name[0]}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{user.name}</Text>
                <Text style={styles.userMeta}>
                  {user.type === "staff" ? "Personal" : user.email}
                  {receiptCount > 0 ? ` · ${receiptCount} kvitton` : ""}
                </Text>
              </View>
              {user.type === "staff" && (
                <View style={styles.staffBadge}>
                  <Text style={styles.staffBadgeText}>Personal</Text>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.light.background,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    color: Colors.light.text,
    textAlign: "center",
  },
  inviteCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
    backgroundColor: Colors.light.primary + "08",
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.light.primary + "20",
  },
  inviteIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.light.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  inviteTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.light.text,
  },
  inviteDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 10,
  },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: Colors.light.textSecondary,
    letterSpacing: 0.5,
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  editBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    color: "#FFF",
  },
  codesCard: {
    marginHorizontal: 20,
    backgroundColor: Colors.light.surface,
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 10,
  },
  codeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  codeText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.light.text,
    letterSpacing: 1,
  },
  codeUsed: {
    color: Colors.light.textSecondary,
    textDecorationLine: "line-through",
  },
  codeMeta: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    backgroundColor: Colors.light.success + "15",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeUsed: {
    backgroundColor: "#F3F4F6",
  },
  statusText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: Colors.light.success,
  },
  statusTextUsed: {
    color: Colors.light.textSecondary,
  },
  codeDeleteBtn: {
    padding: 4,
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginLeft: 32,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 8,
    backgroundColor: Colors.light.surface,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.light.text,
  },
  userMeta: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 3,
  },
  deleteCircle: {
    marginRight: -4,
  },
  staffBadge: {
    backgroundColor: Colors.light.primary + "10",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  staffBadgeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: Colors.light.primary,
  },
});

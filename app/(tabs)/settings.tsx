import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Switch,
  Alert,
  Platform,
  TextInput,
  Share,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { useReceipts, PERSONAL } from "@/lib/receipt-context";
import Colors from "@/constants/colors";

const ADMIN_KEY = "@fryshuset_is_admin";

function SettingsRow({
  icon,
  iconColor,
  label,
  value,
  onPress,
  showArrow = true,
  rightElement,
}: {
  icon: string;
  iconColor?: string;
  label: string;
  value?: string;
  onPress?: () => void;
  showArrow?: boolean;
  rightElement?: React.ReactNode;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.settingsRow,
        pressed && onPress && { backgroundColor: "#F3F4F6" },
      ]}
      onPress={onPress}
      disabled={!onPress && !rightElement}
    >
      <View style={[styles.settingsIconWrap, { backgroundColor: (iconColor || Colors.light.primary) + "15" }]}>
        <Ionicons name={icon as any} size={18} color={iconColor || Colors.light.primary} />
      </View>
      <View style={styles.settingsRowContent}>
        <Text style={styles.settingsRowLabel}>{label}</Text>
        {value ? <Text style={styles.settingsRowValue}>{value}</Text> : null}
      </View>
      {rightElement || (showArrow && onPress && (
        <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
      ))}
    </Pressable>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const {
    receipts, clearAll,
    verksamheter, addVerksamhet, removeVerksamhet,
    registeredUsers, inviteCodes, generateInviteCode,
  } = useReceipts();
  const [isAdmin, setIsAdmin] = useState(false);
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const [newVerksamhet, setNewVerksamhet] = useState("");
  const [showAddVerksamhet, setShowAddVerksamhet] = useState(false);
  const [showUsers, setShowUsers] = useState(false);
  const [showInviteCodes, setShowInviteCodes] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(ADMIN_KEY).then((val) => {
      if (val !== null) {
        try { setIsAdmin(JSON.parse(val)); } catch {}
      }
    });
  }, []);

  const handleToggleAdmin = async (val: boolean) => {
    setIsAdmin(val);
    await AsyncStorage.setItem(ADMIN_KEY, JSON.stringify(val));
    Haptics.selectionAsync();
  };

  const handleClearData = () => {
    Alert.alert(
      "Rensa all data",
      "Är du säker? Alla kvitton och data kommer att tas bort permanent.",
      [
        { text: "Avbryt", style: "cancel" },
        {
          text: "Rensa",
          style: "destructive",
          onPress: async () => {
            await clearAll();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            Alert.alert("Klart", "All data har rensats.");
          },
        },
      ]
    );
  };

  const handleGenerateCode = async () => {
    const code = await generateInviteCode();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      "Inbjudningskod skapad",
      `Kod: ${code}\n\nDela denna kod med den nya användaren.`,
      [
        { text: "OK" },
        {
          text: "Dela",
          onPress: async () => {
            try {
              await Share.share({ message: `Inbjudningskod till Fryshuset Staff: ${code}` });
            } catch {}
          },
        },
      ]
    );
  };

  const handleAddVerksamhet = async () => {
    const trimmed = newVerksamhet.trim();
    if (!trimmed) return;
    if (verksamheter.includes(trimmed)) {
      Alert.alert("Finns redan", `"${trimmed}" finns redan i listan.`);
      return;
    }
    await addVerksamhet(trimmed);
    setNewVerksamhet("");
    setShowAddVerksamhet(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleRemoveVerksamhet = (name: string) => {
    Alert.alert(
      "Ta bort verksamhet",
      `Vill du ta bort "${name}"?`,
      [
        { text: "Avbryt", style: "cancel" },
        {
          text: "Ta bort",
          style: "destructive",
          onPress: async () => {
            await removeVerksamhet(name);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 60 + insets.bottom }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: insets.top + 16 + webTopInset }]}>
        <Text style={styles.headerTitle}>Inställningar</Text>
        <Text style={styles.headerSubtitle}>
          {isAdmin ? "Administratör" : "Personal"}
        </Text>
      </View>

      <View style={styles.roleCard}>
        <View style={styles.roleCardLeft}>
          <View style={[styles.roleAvatar, isAdmin && styles.roleAvatarAdmin]}>
            <Ionicons
              name={isAdmin ? "shield-checkmark" : "person"}
              size={22}
              color={isAdmin ? Colors.light.primary : "#6B7280"}
            />
          </View>
          <View>
            <Text style={styles.roleLabel}>
              {isAdmin ? "Adminläge" : "Personalläge"}
            </Text>
            <Text style={styles.roleDesc}>
              {isAdmin ? "Fullständig åtkomst" : "Begränsad åtkomst"}
            </Text>
          </View>
        </View>
        <Switch
          value={isAdmin}
          onValueChange={handleToggleAdmin}
          trackColor={{ false: "#E5E7EB", true: Colors.light.primary + "60" }}
          thumbColor={isAdmin ? Colors.light.primary : "#FFF"}
        />
      </View>

      {isAdmin ? (
        <>
          <SectionHeader title="PERSONAL" />
          <View style={styles.card}>
            <SettingsRow
              icon="key"
              iconColor="#F59E0B"
              label="Generera inbjudningskod"
              onPress={handleGenerateCode}
            />
            {inviteCodes.length > 0 && (
              <>
                <View style={styles.divider} />
                <SettingsRow
                  icon="list"
                  iconColor="#8B5CF6"
                  label="Inbjudningskoder"
                  value={`${inviteCodes.filter((c) => !c.used).length} aktiva`}
                  onPress={() => setShowInviteCodes(!showInviteCodes)}
                />
                {showInviteCodes && (
                  <View style={styles.subList}>
                    {inviteCodes.map((c) => (
                      <View key={c.code} style={styles.subListItem}>
                        <View style={styles.codeRow}>
                          <Text style={[styles.codeText, c.used && styles.codeUsed]}>{c.code}</Text>
                          <Text style={styles.codeBadge}>
                            {c.used ? "Använd" : "Aktiv"}
                          </Text>
                        </View>
                        <Text style={styles.subListMeta}>
                          {new Date(c.createdAt).toLocaleDateString("sv-SE")}
                          {c.usedBy ? ` · ${c.usedBy}` : ""}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}
            <View style={styles.divider} />
            <SettingsRow
              icon="people"
              label="Registrerade användare"
              value={`${PERSONAL.length + registeredUsers.length} personer`}
              onPress={() => setShowUsers(!showUsers)}
            />
            {showUsers && (
              <View style={styles.subList}>
                {PERSONAL.map((name) => (
                  <View key={name} style={styles.subListItem}>
                    <View style={styles.userRow}>
                      <View style={styles.userAvatar}>
                        <Text style={styles.userAvatarText}>{name[0]}</Text>
                      </View>
                      <View>
                        <Text style={styles.subListText}>{name}</Text>
                        <Text style={styles.subListMeta}>Personal</Text>
                      </View>
                    </View>
                  </View>
                ))}
                {registeredUsers.map((user) => (
                  <View key={user.id} style={styles.subListItem}>
                    <View style={styles.userRow}>
                      <View style={styles.userAvatar}>
                        <Text style={styles.userAvatarText}>{user.name[0]}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.subListText}>{user.name}</Text>
                        <Text style={styles.subListMeta}>{user.email}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          <SectionHeader title="VERKSAMHETER" />
          <View style={styles.card}>
            {verksamheter.map((v, i) => (
              <View key={v}>
                {i > 0 && <View style={styles.divider} />}
                <View style={styles.verksamhetRow}>
                  <View style={[styles.settingsIconWrap, { backgroundColor: Colors.light.primary + "15" }]}>
                    <Ionicons name="business" size={18} color={Colors.light.primary} />
                  </View>
                  <Text style={[styles.settingsRowLabel, { flex: 1 }]}>{v}</Text>
                  <Pressable
                    onPress={() => handleRemoveVerksamhet(v)}
                    hitSlop={8}
                  >
                    <Ionicons name="close-circle" size={20} color="#D1D5DB" />
                  </Pressable>
                </View>
              </View>
            ))}
            <View style={styles.divider} />
            {showAddVerksamhet ? (
              <View style={styles.addVerksamhetForm}>
                <TextInput
                  style={styles.addVerksamhetInput}
                  placeholder="Namn på verksamhet..."
                  placeholderTextColor="#9CA3AF"
                  value={newVerksamhet}
                  onChangeText={setNewVerksamhet}
                  autoFocus
                  onSubmitEditing={handleAddVerksamhet}
                />
                <Pressable
                  style={[styles.addVerksamhetBtn, !newVerksamhet.trim() && { opacity: 0.4 }]}
                  onPress={handleAddVerksamhet}
                  disabled={!newVerksamhet.trim()}
                >
                  <Ionicons name="checkmark" size={18} color="#FFF" />
                </Pressable>
                <Pressable
                  style={styles.cancelVerksamhetBtn}
                  onPress={() => { setShowAddVerksamhet(false); setNewVerksamhet(""); }}
                >
                  <Ionicons name="close" size={18} color="#6B7280" />
                </Pressable>
              </View>
            ) : (
              <SettingsRow
                icon="add-circle"
                iconColor={Colors.light.success}
                label="Lägg till verksamhet"
                onPress={() => setShowAddVerksamhet(true)}
              />
            )}
          </View>

          <SectionHeader title="SYSTEMHANTERING" />
          <View style={styles.card}>
            <SettingsRow
              icon="trash"
              iconColor={Colors.light.error}
              label="Rensa all data"
              onPress={handleClearData}
            />
          </View>

          <SectionHeader title="STATISTIK" />
          <View style={styles.card}>
            <SettingsRow
              icon="checkmark-circle"
              iconColor={Colors.light.success}
              label="Godkända kvitton"
              value={String(receipts.filter((r) => r.status === "approved").length)}
              showArrow={false}
            />
            <View style={styles.divider} />
            <SettingsRow
              icon="time"
              iconColor="#F59E0B"
              label="Väntande kvitton"
              value={String(receipts.filter((r) => r.status === "pending").length)}
              showArrow={false}
            />
            <View style={styles.divider} />
            <SettingsRow
              icon="archive"
              iconColor="#6B7280"
              label="Arkiverade kvitton"
              value={String(receipts.filter((r) => r.status === "archived").length)}
              showArrow={false}
            />
          </View>
        </>
      ) : (
        <>
          <SectionHeader title="PROFIL" />
          <View style={styles.card}>
            <SettingsRow
              icon="person"
              label="Namn"
              value="Personal"
              showArrow={false}
            />
            <View style={styles.divider} />
            <SettingsRow
              icon="mail"
              iconColor="#3B82F6"
              label="E-post"
              value="personal@fryshuset.se"
              showArrow={false}
            />
          </View>

          <SectionHeader title="MINA KVITTON" />
          <View style={styles.card}>
            <SettingsRow
              icon="receipt"
              label="Registrerade kvitton"
              value={String(receipts.length)}
              showArrow={false}
            />
            <View style={styles.divider} />
            <SettingsRow
              icon="checkmark-circle"
              iconColor={Colors.light.success}
              label="Godkända"
              value={String(receipts.filter((r) => r.status === "approved").length)}
              showArrow={false}
            />
            <View style={styles.divider} />
            <SettingsRow
              icon="time"
              iconColor="#F59E0B"
              label="Väntande"
              value={String(receipts.filter((r) => r.status === "pending").length)}
              showArrow={false}
            />
          </View>

          <SectionHeader title="INFORMATION" />
          <View style={styles.card}>
            <SettingsRow
              icon="business"
              label="Verksamhet"
              value="Fisksätra Fritidsgård"
              showArrow={false}
            />
          </View>

          <SectionHeader title="OM APPEN" />
          <View style={styles.card}>
            <SettingsRow
              icon="information-circle"
              iconColor="#3B82F6"
              label="Version"
              value="1.0.0"
              showArrow={false}
            />
            <View style={styles.divider} />
            <SettingsRow
              icon="heart"
              iconColor={Colors.light.primary}
              label="Fryshuset Staff"
              value="Kvittohantering"
              showArrow={false}
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  headerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: Colors.light.text,
  },
  headerSubtitle: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.light.textSecondary,
    marginTop: 4,
  },
  roleCard: {
    marginHorizontal: 24,
    marginBottom: 20,
    backgroundColor: Colors.light.surface,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  roleCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  roleAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  roleAvatarAdmin: {
    backgroundColor: Colors.light.primary + "15",
  },
  roleLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.light.text,
  },
  roleDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  sectionHeader: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: Colors.light.textSecondary,
    letterSpacing: 0.5,
    paddingHorizontal: 24,
    marginBottom: 8,
    marginTop: 4,
  },
  card: {
    marginHorizontal: 24,
    marginBottom: 20,
    backgroundColor: Colors.light.surface,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  settingsIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsRowContent: {
    flex: 1,
  },
  settingsRowLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.light.text,
  },
  settingsRowValue: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginLeft: 62,
  },
  subList: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  subListItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  subListText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: Colors.light.text,
  },
  subListMeta: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  userAvatarText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: Colors.light.primary,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
  codeBadge: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
    color: Colors.light.success,
    backgroundColor: Colors.light.success + "15",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: "hidden",
  },
  verksamhetRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  addVerksamhetForm: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  addVerksamhetInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  addVerksamhetBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.light.success,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelVerksamhetBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
});

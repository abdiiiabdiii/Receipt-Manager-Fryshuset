import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Switch,
  Alert,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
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
  const { receipts, clearAll, verksamheter, registeredUsers } = useReceipts();
  const [isAdmin, setIsAdmin] = useState(false);
  const webTopInset = Platform.OS === "web" ? 67 : 0;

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
          <SectionHeader title="ADMINISTRATION" />
          <View style={styles.card}>
            <SettingsRow
              icon="people"
              label="Registrerade användare"
              value={`${PERSONAL.length + registeredUsers.length} personer`}
              onPress={() => router.push("/users-detail")}
            />
            <View style={styles.divider} />
            <SettingsRow
              icon="business"
              iconColor="#8B5CF6"
              label="Verksamheter"
              value={`${verksamheter.length} st`}
              onPress={() => router.push("/verksamhet-detail")}
            />
          </View>

          <SectionHeader title="STATISTIK" />
          <View style={styles.card}>
            <SettingsRow
              icon="receipt"
              label="Totalt antal kvitton"
              value={String(receipts.length)}
              showArrow={false}
            />
            <View style={styles.divider} />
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

      <Pressable
        style={({ pressed }) => [
          styles.logoutBtn,
          pressed && { opacity: 0.85 },
        ]}
        onPress={() => {
          Alert.alert(
            "Logga ut",
            "Vill du logga ut från Fryshuset Staff?",
            [
              { text: "Avbryt", style: "cancel" },
              {
                text: "Logga ut",
                style: "destructive",
                onPress: () => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                },
              },
            ]
          );
        }}
      >
        <Ionicons name="log-out-outline" size={18} color={Colors.light.error} />
        <Text style={styles.logoutText}>Logga ut</Text>
      </Pressable>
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
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: 24,
    marginTop: 8,
    marginBottom: 20,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.light.error + "10",
    borderWidth: 1,
    borderColor: Colors.light.error + "20",
  },
  logoutText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.light.error,
  },
});

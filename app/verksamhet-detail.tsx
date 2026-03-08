import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useState } from "react";
import * as Haptics from "expo-haptics";
import { useReceipts } from "@/lib/receipt-context";
import Colors from "@/constants/colors";

const VERKSAMHET_ICONS: Record<string, string> = {
  "Fredagsboll": "football",
  "FoodFactory": "restaurant",
  "DIY": "construct",
  "Dans": "musical-notes",
  "Gym": "barbell",
  "Bulle & Snack": "cafe",
};

const VERKSAMHET_COLORS: Record<string, string> = {
  "Fredagsboll": "#22C55E",
  "FoodFactory": "#F59E0B",
  "DIY": "#8B5CF6",
  "Dans": "#EC4899",
  "Gym": "#3B82F6",
  "Bulle & Snack": "#F97316",
};

export default function VerksamhetDetailScreen() {
  const insets = useSafeAreaInsets();
  const { verksamheter, addVerksamhet, removeVerksamhet, receipts } = useReceipts();
  const [newName, setNewName] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const handleAdd = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (verksamheter.includes(trimmed)) {
      Alert.alert("Finns redan", `"${trimmed}" finns redan.`);
      return;
    }
    await addVerksamhet(trimmed);
    setNewName("");
    setShowAdd(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleRemove = (name: string) => {
    const receiptCount = receipts.filter((r) => r.verksamhet === name).length;
    Alert.alert(
      "Ta bort verksamhet",
      `Vill du ta bort "${name}"?${receiptCount > 0 ? `\n\n${receiptCount} kvitton är kopplade till denna verksamhet.` : ""}`,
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

  const getIcon = (name: string) => VERKSAMHET_ICONS[name] || "ellipse";
  const getColor = (name: string) => VERKSAMHET_COLORS[name] || Colors.light.primary;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 12 + webTopInset }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.light.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Verksamheter</Text>
        <Pressable
          onPress={() => setShowAdd(!showAdd)}
          style={styles.addBtn}
        >
          <Ionicons name={showAdd ? "close" : "add"} size={24} color={Colors.light.primary} />
        </Pressable>
      </View>

      {showAdd && (
        <View style={styles.addForm}>
          <TextInput
            style={styles.addInput}
            placeholder="Namn på ny verksamhet..."
            placeholderTextColor="#9CA3AF"
            value={newName}
            onChangeText={setNewName}
            autoFocus
            onSubmitEditing={handleAdd}
          />
          <Pressable
            style={[styles.addConfirmBtn, !newName.trim() && { opacity: 0.4 }]}
            onPress={handleAdd}
            disabled={!newName.trim()}
          >
            <Text style={styles.addConfirmText}>Lägg till</Text>
          </Pressable>
        </View>
      )}

      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.countLabel}>{verksamheter.length} verksamheter</Text>

        {verksamheter.map((v) => {
          const count = receipts.filter((r) => r.verksamhet === v).length;
          const total = receipts
            .filter((r) => r.verksamhet === v)
            .reduce((s, r) => s + r.amount, 0);
          const color = getColor(v);

          return (
            <View key={v} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={[styles.iconCircle, { backgroundColor: color + "15" }]}>
                  <Ionicons name={getIcon(v) as any} size={22} color={color} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>{v}</Text>
                  <Text style={styles.cardMeta}>
                    {count} kvitton · {total.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} kr
                  </Text>
                </View>
                <Pressable
                  onPress={() => handleRemove(v)}
                  hitSlop={10}
                  style={styles.removeBtn}
                >
                  <Ionicons name="trash-outline" size={18} color="#D1D5DB" />
                </Pressable>
              </View>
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
    backgroundColor: Colors.light.surface,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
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
  addBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  addForm: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: Colors.light.surface,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  addInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  addConfirmBtn: {
    backgroundColor: Colors.light.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  addConfirmText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: "#FFF",
  },
  countLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: Colors.light.textSecondary,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
  },
  card: {
    marginHorizontal: 20,
    marginBottom: 10,
    backgroundColor: Colors.light.surface,
    borderRadius: 14,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.light.text,
  },
  cardMeta: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 3,
  },
  removeBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
});

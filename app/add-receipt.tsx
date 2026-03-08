import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { useReceipts, PERSONAL } from "@/lib/receipt-context";
import Colors from "@/constants/colors";

function DropdownSelector({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable
        style={[styles.dropdownTrigger, open && styles.dropdownTriggerActive]}
        onPress={() => setOpen(!open)}
      >
        <Text
          style={[
            styles.dropdownTriggerText,
            !value && { color: "#9CA3AF" },
          ]}
        >
          {value || `Välj ${label.toLowerCase()}...`}
        </Text>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={16}
          color="#9CA3AF"
        />
      </Pressable>
      {open && (
        <View style={styles.dropdownList}>
          {options.map((opt) => (
            <Pressable
              key={opt}
              style={[
                styles.dropdownItem,
                opt === value && styles.dropdownItemActive,
              ]}
              onPress={() => {
                onChange(opt);
                setOpen(false);
                Haptics.selectionAsync();
              }}
            >
              <Text
                style={[
                  styles.dropdownItemText,
                  opt === value && styles.dropdownItemTextActive,
                ]}
              >
                {opt}
              </Text>
              {opt === value && (
                <Ionicons name="checkmark" size={16} color={Colors.light.primary} />
              )}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export default function AddReceiptScreen() {
  const { addReceipt, verksamheter } = useReceipts();
  const [imageUri, setImageUri] = useState("");
  const [store, setStore] = useState("");
  const [amount, setAmount] = useState("");
  const [verksamhet, setVerksamhet] = useState("");
  const [person, setPerson] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Behörighet krävs", "Vi behöver åtkomst till kameran för att fota kvitton.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Behörighet krävs", "Vi behöver åtkomst till bildbiblioteket.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.7,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleSave = async () => {
    if (!amount || parseFloat(amount.replace(",", ".")) <= 0) {
      Alert.alert("Saknas", "Ange ett giltigt belopp.");
      return;
    }
    if (!verksamhet) {
      Alert.alert("Saknas", "Välj en verksamhet.");
      return;
    }
    if (!person) {
      Alert.alert("Saknas", "Välj en person.");
      return;
    }

    setSaving(true);
    try {
      await addReceipt({
        imageUri,
        store,
        amount: parseFloat(amount.replace(",", ".")),
        verksamhet,
        person,
        comment,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      Alert.alert("Fel", "Kunde inte spara kvittot. Försök igen.");
    } finally {
      setSaving(false);
    }
  };

  const isValid = amount && verksamhet && person;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.light.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 60, paddingTop: 20 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.imageSection}>
          {imageUri ? (
            <View style={styles.imagePreview}>
              <Image
                source={{ uri: imageUri }}
                style={styles.previewImage}
                contentFit="cover"
              />
              <Pressable
                style={styles.removeImage}
                onPress={() => setImageUri("")}
              >
                <Ionicons name="close" size={16} color="#FFF" />
              </Pressable>
            </View>
          ) : (
            <View style={styles.imagePlaceholder}>
              <View style={styles.cameraButtons}>
                <Pressable
                  style={({ pressed }) => [
                    styles.cameraBtn,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={takePhoto}
                >
                  <Ionicons name="camera" size={28} color={Colors.light.primary} />
                  <Text style={styles.cameraBtnText}>Fota kvitto</Text>
                </Pressable>
                <View style={styles.cameraDivider} />
                <Pressable
                  style={({ pressed }) => [
                    styles.cameraBtn,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={pickImage}
                >
                  <Ionicons name="images-outline" size={28} color="#6B7280" />
                  <Text style={styles.cameraBtnText}>Välj bild</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        <View style={styles.formSection}>
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Butik / Leverantör</Text>
            <TextInput
              style={styles.textInput}
              placeholder="t.ex. ICA Kvantum"
              placeholderTextColor="#9CA3AF"
              value={store}
              onChangeText={setStore}
            />
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>
              Belopp (kr) <Text style={{ color: Colors.light.primary }}>*</Text>
            </Text>
            <TextInput
              style={styles.textInput}
              placeholder="0,00"
              placeholderTextColor="#9CA3AF"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />
          </View>

          <DropdownSelector
            label="Verksamhet *"
            options={verksamheter}
            value={verksamhet}
            onChange={setVerksamhet}
          />

          <DropdownSelector
            label="Person *"
            options={PERSONAL}
            value={person}
            onChange={setPerson}
          />

          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Kommentar</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              placeholder="Valfri kommentar..."
              placeholderTextColor="#9CA3AF"
              value={comment}
              onChangeText={setComment}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.saveBtn,
              !isValid && styles.saveBtnDisabled,
              pressed && isValid && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
            onPress={handleSave}
            disabled={!isValid || saving}
          >
            <Ionicons name="checkmark" size={20} color="#FFF" />
            <Text style={styles.saveBtnText}>
              {saving ? "Sparar..." : "Spara kvitto"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  imageSection: {
    paddingHorizontal: 24,
    paddingTop: 0,
    marginBottom: 8,
  },
  imagePlaceholder: {
    backgroundColor: Colors.light.surface,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
    overflow: "hidden",
  },
  cameraButtons: {
    flexDirection: "row",
    alignItems: "center",
  },
  cameraBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 30,
    gap: 8,
  },
  cameraBtnText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  cameraDivider: {
    width: 1,
    height: 50,
    backgroundColor: "#E5E7EB",
  },
  imagePreview: {
    position: "relative",
    borderRadius: 16,
    overflow: "hidden",
  },
  previewImage: {
    width: "100%",
    height: 200,
    borderRadius: 16,
  },
  removeImage: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  formSection: {
    paddingHorizontal: 24,
    paddingTop: 8,
    gap: 4,
  },
  fieldWrap: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: Colors.light.text,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  textArea: {
    minHeight: 80,
    paddingTop: 12,
  },
  dropdownTrigger: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  dropdownTriggerActive: {
    borderColor: Colors.light.primary,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  dropdownTriggerText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.light.text,
  },
  dropdownList: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: Colors.light.primary,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    overflow: "hidden",
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  dropdownItemActive: {
    backgroundColor: "#FEF2F2",
  },
  dropdownItemText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.light.text,
  },
  dropdownItemTextActive: {
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.primary,
  },
  actions: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  saveBtn: {
    backgroundColor: Colors.light.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#FFF",
  },
});

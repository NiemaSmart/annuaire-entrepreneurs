import { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { api, formatError } from "../../src/api/client";
import { colors } from "../../src/theme/colors";

export default function NewProduct() {
  const router = useRouter();
  const { business_id } = useLocalSearchParams<{ business_id: string }>();
  const [form, setForm] = useState({ name: "", description: "", price: "", stock: "10" });
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!form.name || !form.price) return Alert.alert("Erreur", "Nom et prix requis.");
    setLoading(true);
    try {
      await api.post("/products", {
        business_id, name: form.name, description: form.description,
        price: parseFloat(form.price), stock: parseInt(form.stock || "0"),
      });
      Alert.alert("Succès", "Produit ajouté", [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) { Alert.alert("Erreur", formatError(e)); }
    setLoading(false);
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}><ArrowLeft size={22} color={colors.text} /></TouchableOpacity>
          <Text style={styles.title}>Nouveau produit</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Text style={styles.label}>Nom *</Text>
          <TextInput style={styles.input} value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholderTextColor={colors.textDisabled} />
          <Text style={styles.label}>Description</Text>
          <TextInput style={[styles.input, { minHeight: 70, textAlignVertical: "top" }]} multiline value={form.description} onChangeText={(v) => setForm({ ...form, description: v })} />
          <Text style={styles.label}>Prix FCFA *</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={form.price} onChangeText={(v) => setForm({ ...form, price: v })} />
          <Text style={styles.label}>Stock</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={form.stock} onChangeText={(v) => setForm({ ...form, stock: v })} />
          <TouchableOpacity testID="submit-product" style={[styles.btn, loading && { opacity: 0.7 }]} onPress={submit} disabled={loading}>
            <Text style={styles.btnText}>{loading ? "Envoi..." : "Ajouter"}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 16, fontWeight: "800", color: colors.text },
  label: { fontSize: 12, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase" },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: "#fff", paddingHorizontal: 14, paddingVertical: 12, color: colors.text, fontSize: 15 },
  btn: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 10 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});

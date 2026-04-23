import { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { api, formatError } from "../../src/api/client";
import { colors } from "../../src/theme/colors";

const SECTORS = ["Alimentation", "Mode & Textile", "Artisanat", "Services", "Technologie", "Santé", "Beauté", "Construction", "Agriculture", "Transport", "Restauration", "Éducation", "Finance", "Commerce", "Immobilier"];
const COUNTRIES = [{ c: "BF", n: "Burkina 🇧🇫" }, { c: "SN", n: "Sénégal 🇸🇳" }, { c: "NE", n: "Niger 🇳🇪" }];

export default function NewBusiness() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "", sector: "Commerce", country: "BF" as "BF" | "SN" | "NE",
    city: "", neighborhood: "", description: "", phone: "", whatsapp: "",
    is_formal: true,
  });
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!form.name || !form.city || !form.whatsapp) {
      return Alert.alert("Erreur", "Nom, ville et WhatsApp sont requis.");
    }
    setLoading(true);
    try {
      await api.post("/businesses", { ...form, address: form.neighborhood ? `${form.neighborhood}, ${form.city}` : form.city });
      Alert.alert("Succès", "Votre entreprise est soumise à modération.", [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert("Erreur", formatError(e));
    } finally { setLoading(false); }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
            <ArrowLeft size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Nouvelle entreprise</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>
          <Field label="Nom de l'entreprise *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />

          <Text style={styles.label}>Secteur</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {SECTORS.map((s) => (
                <TouchableOpacity key={s} style={[styles.chip, form.sector === s && styles.chipActive]} onPress={() => setForm({ ...form, sector: s })}>
                  <Text style={[styles.chipText, form.sector === s && { color: "#fff" }]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Text style={styles.label}>Pays</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {COUNTRIES.map(({ c, n }) => (
              <TouchableOpacity key={c} style={[styles.chip, { flex: 1 }, form.country === c && styles.chipActive]} onPress={() => setForm({ ...form, country: c as any })}>
                <Text style={[styles.chipText, form.country === c && { color: "#fff" }]}>{n}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Field label="Ville *" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
          <Field label="Quartier" value={form.neighborhood} onChange={(v) => setForm({ ...form, neighborhood: v })} />
          <Field label="Téléphone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} keyboardType="phone-pad" />
          <Field label="WhatsApp *" value={form.whatsapp} onChange={(v) => setForm({ ...form, whatsapp: v })} keyboardType="phone-pad" placeholder="+226..." />
          <Field label="Description" value={form.description} onChange={(v) => setForm({ ...form, description: v })} multiline />

          <View style={{ flexDirection: "row", gap: 8 }}>
            {[{ k: true, n: "Formel" }, { k: false, n: "Informel" }].map(({ k, n }) => (
              <TouchableOpacity key={String(k)} style={[styles.chip, { flex: 1 }, form.is_formal === k && styles.chipActive]} onPress={() => setForm({ ...form, is_formal: k })}>
                <Text style={[styles.chipText, form.is_formal === k && { color: "#fff" }]}>{n}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity testID="submit-new-business" style={[styles.btn, loading && { opacity: 0.7 }]} onPress={submit} disabled={loading}>
            <Text style={styles.btnText}>{loading ? "Envoi..." : "Créer"}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, value, onChange, placeholder, multiline, keyboardType }: any) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && { minHeight: 80, textAlignVertical: "top" }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textDisabled}
        multiline={multiline}
        keyboardType={keyboardType}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 16, fontWeight: "800", color: colors.text },
  label: { fontSize: 12, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase", marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: "#fff", paddingHorizontal: 14, paddingVertical: 12, color: colors.text, fontSize: 15 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff", alignItems: "center" },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontWeight: "600", color: colors.text, fontSize: 13 },
  btn: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 10 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});

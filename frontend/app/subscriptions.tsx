import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { ArrowLeft, Plus, Trash2, Bell } from "lucide-react-native";
import { api } from "../src/api/client";
import { colors } from "../src/theme/colors";
import { useAuth } from "../src/contexts/AuthContext";

const SECTORS = ["Alimentation", "Mode & Textile", "Artisanat", "Services", "Technologie", "Santé", "Beauté", "Construction", "Agriculture", "Transport", "Restauration", "Éducation", "Finance", "Commerce", "Immobilier"];
const COUNTRIES = [{ c: "BF", n: "🇧🇫 Burkina" }, { c: "SN", n: "🇸🇳 Sénégal" }, { c: "NE", n: "🇳🇪 Niger" }];

export default function Subscriptions() {
  const router = useRouter();
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [country, setCountry] = useState<"BF" | "SN" | "NE">((user?.country as any) || "BF");
  const [sector, setSector] = useState<string>("");
  const [neighborhood, setNeighborhood] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/subscriptions");
      setItems(data);
    } catch {}
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

  async function add() {
    if (!country) return Alert.alert("Pays requis");
    try {
      await api.post("/subscriptions", { country, sector: sector || null, neighborhood: neighborhood || null });
      setSector(""); setNeighborhood("");
      fetchData();
    } catch (e: any) {
      Alert.alert("Erreur", e?.response?.data?.detail || "Impossible d'ajouter");
    }
  }
  async function del(id: string) {
    await api.delete(`/subscriptions/${id}`);
    fetchData();
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Mes alertes</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Créer une alerte</Text>
          <Text style={styles.label}>Pays</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {COUNTRIES.map(({ c, n }) => (
              <TouchableOpacity key={c} style={[styles.chip, { flex: 1 }, country === c && styles.chipActive]} onPress={() => setCountry(c as any)}>
                <Text style={[styles.chipText, country === c && { color: "#fff" }]}>{n}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Secteur (optionnel)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TouchableOpacity style={[styles.chipSm, !sector && styles.chipActive]} onPress={() => setSector("")}>
                <Text style={[styles.chipText, !sector && { color: "#fff" }]}>Tous</Text>
              </TouchableOpacity>
              {SECTORS.map((s) => (
                <TouchableOpacity key={s} style={[styles.chipSm, sector === s && styles.chipActive]} onPress={() => setSector(sector === s ? "" : s)}>
                  <Text style={[styles.chipText, sector === s && { color: "#fff" }]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Text style={styles.label}>Quartier (optionnel)</Text>
          <TextInput style={styles.input} placeholder="Ex: Tampouy, Plateau..." placeholderTextColor={colors.textDisabled} value={neighborhood} onChangeText={setNeighborhood} />

          <TouchableOpacity testID="add-sub" style={styles.btn} onPress={add}>
            <Plus size={16} color="#fff" />
            <Text style={styles.btnText}>Ajouter l'alerte</Text>
          </TouchableOpacity>
        </View>

        <View>
          <Text style={styles.sectionTitle}>Mes abonnements ({items.length})</Text>
          {loading ? <ActivityIndicator color={colors.primary} /> : items.length === 0 ? (
            <Text style={styles.empty}>Vous n'avez aucune alerte. Créez-en une pour être notifié.</Text>
          ) : items.map((s) => (
            <View key={s.id} style={styles.subCard} testID={`sub-${s.id}`}>
              <Bell size={20} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.subTitle}>
                  {s.country} {s.sector ? `· ${s.sector}` : ""} {s.neighborhood ? `· ${s.neighborhood}` : ""}
                </Text>
                <Text style={styles.subMeta}>Alerte active</Text>
              </View>
              <TouchableOpacity onPress={() => del(s.id)} style={{ padding: 6 }}>
                <Trash2 size={18} color={colors.error} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "800", color: colors.text },
  card: { backgroundColor: "#fff", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border, gap: 10 },
  sectionTitle: { fontWeight: "800", color: colors.text, fontSize: 16, marginBottom: 8 },
  label: { fontSize: 12, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase" },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, color: colors.text, backgroundColor: "#fff" },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  chipSm: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff" },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontWeight: "600", color: colors.text, fontSize: 13 },
  btn: { flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center", backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, marginTop: 4 },
  btnText: { color: "#fff", fontWeight: "700" },
  subCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.border, marginTop: 8 },
  subTitle: { fontWeight: "700", color: colors.text },
  subMeta: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  empty: { textAlign: "center", color: colors.textDisabled, padding: 20 },
});

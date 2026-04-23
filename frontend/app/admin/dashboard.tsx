import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { ArrowLeft, Check, X } from "lucide-react-native";
import { api } from "../../src/api/client";
import { colors } from "../../src/theme/colors";

export default function AdminDashboard() {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"biz" | "users">("biz");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [b, u] = await Promise.all([
        api.get("/moderation/pending"),
        api.get("/moderation/users"),
      ]);
      setBusinesses(b.data);
      setUsers(u.data);
    } catch (e: any) {
      if (e?.response?.status === 403) Alert.alert("Accès refusé");
    }
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

  async function moderateBiz(id: string, status: "approved" | "rejected") {
    await api.post(`/moderation/businesses/${id}`, { status });
    fetchData();
  }
  async function moderateUser(id: string, status: "approved" | "rejected") {
    await api.post(`/moderation/users/${id}`, { status });
    fetchData();
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Modération</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity testID="tab-biz" style={[styles.tab, tab === "biz" && styles.tabActive]} onPress={() => setTab("biz")}>
          <Text style={[styles.tabText, tab === "biz" && { color: "#fff" }]}>Entreprises ({businesses.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="tab-users" style={[styles.tab, tab === "users" && styles.tabActive]} onPress={() => setTab("users")}>
          <Text style={[styles.tabText, tab === "users" && { color: "#fff" }]}>Vendeurs ({users.length})</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          {tab === "biz" && businesses.length === 0 && <Text style={styles.empty}>Aucune fiche en attente</Text>}
          {tab === "biz" && businesses.map((b) => (
            <View key={b.id} style={styles.card} testID={`mod-biz-${b.id}`}>
              <Text style={styles.cardTitle}>{b.name}</Text>
              <Text style={styles.cardSub}>{b.sector} · {b.city}, {b.country}</Text>
              <Text style={styles.cardDesc}>{b.description}</Text>
              <View style={styles.actions}>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.error }]} onPress={() => moderateBiz(b.id, "rejected")}>
                  <X size={16} color="#fff" /><Text style={styles.actionText}>Rejeter</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.success }]} onPress={() => moderateBiz(b.id, "approved")}>
                  <Check size={16} color="#fff" /><Text style={styles.actionText}>Approuver</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          {tab === "users" && users.length === 0 && <Text style={styles.empty}>Aucun vendeur en attente</Text>}
          {tab === "users" && users.map((u) => (
            <View key={u.id} style={styles.card} testID={`mod-user-${u.id}`}>
              <Text style={styles.cardTitle}>{u.name}</Text>
              <Text style={styles.cardSub}>{u.email} · {u.country}</Text>
              <View style={styles.actions}>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.error }]} onPress={() => moderateUser(u.id, "rejected")}>
                  <X size={16} color="#fff" /><Text style={styles.actionText}>Rejeter</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.success }]} onPress={() => moderateUser(u.id, "approved")}>
                  <Check size={16} color="#fff" /><Text style={styles.actionText}>Approuver</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "800", color: colors.text },
  tabs: { flexDirection: "row", padding: 16, gap: 8 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff", alignItems: "center" },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontWeight: "700", color: colors.text, fontSize: 13 },
  empty: { textAlign: "center", color: colors.textDisabled, padding: 40 },
  card: { backgroundColor: "#fff", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontWeight: "800", color: colors.text, fontSize: 15 },
  cardSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  cardDesc: { color: colors.textSecondary, fontSize: 13, marginTop: 6 },
  actions: { flexDirection: "row", gap: 8, marginTop: 12 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 10 },
  actionText: { color: "#fff", fontWeight: "700" },
});

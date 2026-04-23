import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { ArrowLeft, Check, X, BadgeCheck, TrendingUp, Users, Store, ShoppingBag, MessageCircle } from "lucide-react-native";
import { api } from "../../src/api/client";
import { colors } from "../../src/theme/colors";
import { useAuth } from "../../src/contexts/AuthContext";

export default function AdminDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [approved, setApproved] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"stats" | "biz" | "users" | "verify">("stats");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [b, u, s, ap] = await Promise.all([
        api.get("/moderation/pending"),
        api.get("/moderation/users"),
        api.get("/admin/stats"),
        api.get("/businesses"),
      ]);
      setBusinesses(b.data);
      setUsers(u.data);
      setStats(s.data);
      setApproved(ap.data);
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
  async function toggleVerify(id: string, current: boolean) {
    try {
      await api.post(`/admin/businesses/${id}/verify`, { verified: !current });
      fetchData();
    } catch (e: any) {
      Alert.alert("Erreur", e?.response?.data?.detail || "Action réservée à l'admin");
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Tableau de bord</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        <TabBtn id="stats" label="📊 Stats" tab={tab} setTab={setTab} />
        <TabBtn id="biz" label={`Entreprises (${businesses.length})`} tab={tab} setTab={setTab} />
        <TabBtn id="users" label={`Vendeurs (${users.length})`} tab={tab} setTab={setTab} />
        {user?.role === "admin" && <TabBtn id="verify" label="✓ Vérifications" tab={tab} setTab={setTab} />}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          {tab === "stats" && stats && (
            <>
              <View style={styles.statsRow}>
                <StatCard icon={<Store size={22} color={colors.primary} />} label="Entreprises" value={stats.total_businesses} />
                <StatCard icon={<BadgeCheck size={22} color={colors.verified} />} label="Vérifiés" value={stats.verified} />
              </View>
              <View style={styles.statsRow}>
                <StatCard icon={<MessageCircle size={22} color={colors.whatsapp} />} label="Clics WhatsApp" value={stats.total_whatsapp_clicks} />
                <StatCard icon={<TrendingUp size={22} color={colors.warning} />} label="En attente" value={stats.pending} />
              </View>
              <View style={styles.statsRow}>
                <StatCard icon={<ShoppingBag size={22} color={colors.secondary} />} label="Produits" value={stats.total_products} />
                <StatCard icon={<Users size={22} color={colors.info} />} label="Utilisateurs" value={stats.total_users} />
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Répartition par pays</Text>
                {stats.by_country.map((c: any) => {
                  const flag = c.country === "BF" ? "🇧🇫" : c.country === "SN" ? "🇸🇳" : "🇳🇪";
                  const name = c.country === "BF" ? "Burkina Faso" : c.country === "SN" ? "Sénégal" : "Niger";
                  const pct = stats.total_businesses ? Math.round((c.count / stats.total_businesses) * 100) : 0;
                  return (
                    <View key={c.country} style={styles.countryRow}>
                      <Text style={styles.countryLabel}>{flag} {name}</Text>
                      <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${pct}%` }]} />
                      </View>
                      <Text style={styles.countryCount}>{c.count}</Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Top 5 WhatsApp</Text>
                {stats.top_whatsapp.map((b: any, idx: number) => (
                  <View key={b.id} style={styles.topRow}>
                    <Text style={styles.topRank}>#{idx + 1}</Text>
                    <Text style={styles.topName} numberOfLines={1}>{b.name}</Text>
                    <Text style={styles.topCount}>{b.whatsapp_clicks || 0}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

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

          {tab === "verify" && approved.map((b: any) => (
            <View key={b.id} style={styles.card} testID={`verify-${b.id}`}>
              <View style={styles.verifyHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{b.name}</Text>
                  <Text style={styles.cardSub}>{b.sector} · {b.city}, {b.country}</Text>
                </View>
                {b.verified && <BadgeCheck size={22} color={colors.verified} />}
              </View>
              <TouchableOpacity
                style={[styles.verifyBtn, b.verified ? styles.verifyOff : styles.verifyOn]}
                onPress={() => toggleVerify(b.id, !!b.verified)}
              >
                <BadgeCheck size={16} color="#fff" />
                <Text style={styles.actionText}>{b.verified ? "Retirer la vérification" : "Marquer comme Vérifié"}</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function TabBtn({ id, label, tab, setTab }: any) {
  return (
    <TouchableOpacity testID={`tab-${id}`} style={[styles.tab, tab === id && styles.tabActive]} onPress={() => setTab(id)}>
      <Text style={[styles.tabText, tab === id && { color: "#fff" }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function StatCard({ icon, label, value }: any) {
  return (
    <View style={styles.statCard}>
      {icon}
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "800", color: colors.text },
  tabs: { paddingHorizontal: 12, paddingBottom: 8, gap: 8, flexDirection: "row" },
  tab: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff" },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontWeight: "700", color: colors.text, fontSize: 13 },
  empty: { textAlign: "center", color: colors.textDisabled, padding: 40 },
  card: { backgroundColor: "#fff", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontWeight: "800", color: colors.text, fontSize: 15, marginBottom: 8 },
  cardSub: { color: colors.textSecondary, fontSize: 12, marginTop: -4, marginBottom: 6 },
  cardDesc: { color: colors.textSecondary, fontSize: 13, marginTop: 6 },
  actions: { flexDirection: "row", gap: 8, marginTop: 12 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 10 },
  actionText: { color: "#fff", fontWeight: "700" },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: { flex: 1, backgroundColor: "#fff", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border, gap: 6 },
  statValue: { fontSize: 26, fontWeight: "800", color: colors.text },
  statLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: "600" },
  countryRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  countryLabel: { width: 110, fontWeight: "600", color: colors.text, fontSize: 13 },
  progressBar: { flex: 1, height: 8, backgroundColor: colors.muted, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: 8, backgroundColor: colors.primary, borderRadius: 4 },
  countryCount: { fontWeight: "800", color: colors.text, width: 32, textAlign: "right" },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  topRank: { fontWeight: "800", color: colors.primary, width: 32 },
  topName: { flex: 1, color: colors.text, fontWeight: "600" },
  topCount: { fontWeight: "800", color: colors.whatsapp },
  verifyHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  verifyBtn: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 12, borderRadius: 10, marginTop: 10 },
  verifyOn: { backgroundColor: colors.verified },
  verifyOff: { backgroundColor: colors.textSecondary },
});

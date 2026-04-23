import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { ArrowLeft, Plus, Trash2, Store } from "lucide-react-native";
import { api } from "../../src/api/client";
import { colors } from "../../src/theme/colors";

export default function SellerDashboard() {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/my/businesses");
      const withProducts = await Promise.all(data.map(async (b: any) => {
        const { data: prods } = await api.get("/products", { params: { business_id: b.id } });
        return { ...b, products: prods };
      }));
      setBusinesses(withProducts);
    } catch {} finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

  async function delProduct(id: string) {
    Alert.alert("Supprimer", "Confirmer la suppression ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Supprimer", style: "destructive", onPress: async () => {
        await api.delete(`/products/${id}`);
        fetchData();
      }},
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Espace Vendeur</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <TouchableOpacity testID="new-business-btn" style={styles.newBtn} onPress={() => router.push("/seller/new-business")}>
          <Plus size={18} color="#fff" />
          <Text style={styles.newBtnText}>Nouvelle entreprise</Text>
        </TouchableOpacity>

        {loading ? <ActivityIndicator color={colors.primary} /> : businesses.length === 0 ? (
          <View style={styles.empty}>
            <Store size={50} color={colors.textDisabled} />
            <Text style={styles.emptyText}>Aucune entreprise pour le moment</Text>
          </View>
        ) : businesses.map((b) => (
          <View key={b.id} style={styles.card} testID={`my-biz-${b.id}`}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{b.name}</Text>
              <Text style={[styles.statusBadge, b.status === "approved" ? styles.statusOk : b.status === "pending" ? styles.statusPending : styles.statusReject]}>
                {b.status === "approved" ? "Approuvée" : b.status === "pending" ? "En attente" : "Rejetée"}
              </Text>
            </View>
            <Text style={styles.cardMeta}>{b.sector} · {b.city}, {b.country}</Text>

            <View style={styles.prodHeader}>
              <Text style={styles.prodHeaderText}>Produits ({b.products?.length || 0})</Text>
              <TouchableOpacity
                testID={`add-product-${b.id}`}
                style={styles.addProdBtn}
                onPress={() => router.push({ pathname: "/seller/new-product", params: { business_id: b.id } })}
              >
                <Plus size={14} color={colors.primary} />
                <Text style={styles.addProdText}>Ajouter</Text>
              </TouchableOpacity>
            </View>

            {b.products?.map((p: any) => (
              <View key={p.id} style={styles.prodRow}>
                <Text style={{ flex: 1, color: colors.text }} numberOfLines={1}>{p.name}</Text>
                <Text style={{ color: colors.secondary, fontWeight: "700" }}>{p.price.toLocaleString()}</Text>
                <TouchableOpacity onPress={() => delProduct(p.id)} style={{ padding: 6 }}>
                  <Trash2 size={16} color={colors.error} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "800", color: colors.text },
  newBtn: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 14, marginBottom: 16 },
  newBtnText: { color: "#fff", fontWeight: "700" },
  empty: { alignItems: "center", padding: 40, gap: 10 },
  emptyText: { color: colors.textDisabled },
  card: { backgroundColor: "#fff", borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontWeight: "800", color: colors.text, fontSize: 15, flex: 1 },
  statusBadge: { fontSize: 11, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusOk: { backgroundColor: "#ECFDF5", color: colors.success },
  statusPending: { backgroundColor: "#FEF3E6", color: colors.warning },
  statusReject: { backgroundColor: "#FEE2E2", color: colors.error },
  cardMeta: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
  prodHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  prodHeaderText: { fontWeight: "700", color: colors.text, fontSize: 13 },
  addProdBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  addProdText: { color: colors.primary, fontWeight: "700", fontSize: 13 },
  prodRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
});

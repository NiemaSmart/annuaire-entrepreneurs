import { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Search, Plus } from "lucide-react-native";
import { api } from "../../src/api/client";
import { colors } from "../../src/theme/colors";
import { useCart } from "../../src/contexts/CartContext";

export default function Marketplace() {
  const [products, setProducts] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<Record<string, any>>({});
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const { add } = useCart();

  async function fetchData() {
    try {
      const [p, b] = await Promise.all([
        api.get("/products", { params: q ? { q } : {} }),
        api.get("/businesses"),
      ]);
      setProducts(p.data);
      const map: Record<string, any> = {};
      b.data.forEach((x: any) => { map[x.id] = x; });
      setBusinesses(map);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchData(); }, []);

  function addToCart(p: any) {
    const biz = businesses[p.business_id];
    if (!biz) return;
    add({
      product_id: p.id,
      business_id: p.business_id,
      business_name: biz.name,
      business_whatsapp: biz.whatsapp,
      name: p.name,
      price: p.price,
      quantity: 1,
    });
    Alert.alert("Ajouté au panier", `${p.name} a été ajouté à votre panier.`);
  }

  function renderProduct({ item }: any) {
    const biz = businesses[item.business_id];
    return (
      <View style={styles.card} testID={`product-${item.id}`}>
        <View style={styles.imgPlaceholder}>
          <Text style={styles.imgInitial}>{item.name[0]?.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, padding: 12 }}>
          <Text style={styles.pname} numberOfLines={2}>{item.name}</Text>
          {biz && <Text style={styles.biz} numberOfLines={1}>{biz.name} · {biz.city}</Text>}
          <Text style={styles.price}>{item.price.toLocaleString()} {item.currency}</Text>
        </View>
        <TouchableOpacity testID={`add-${item.id}`} style={styles.addBtn} onPress={() => addToCart(item)}>
          <Plus size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Marketplace</Text>
        <Text style={styles.sub}>{products.length} produits disponibles</Text>
      </View>
      <View style={styles.searchWrap}>
        <Search size={18} color={colors.textSecondary} />
        <TextInput
          testID="marketplace-search"
          style={styles.searchInput}
          placeholder="Rechercher un produit..."
          placeholderTextColor={colors.textDisabled}
          value={q}
          onChangeText={setQ}
          onSubmitEditing={fetchData}
          returnKeyType="search"
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          testID="products-list"
          data={products}
          keyExtractor={(i) => i.id}
          renderItem={renderProduct}
          contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}
          ListEmptyComponent={<Text style={styles.empty}>Aucun produit</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  title: { fontSize: 26, fontWeight: "800", color: colors.text },
  sub: { color: colors.textSecondary, marginTop: 2 },
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 10,
    margin: 16, marginTop: 8, backgroundColor: "#fff",
    borderRadius: 14, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: colors.text },
  card: {
    flexDirection: "row", backgroundColor: "#fff", borderRadius: 14, borderWidth: 1,
    borderColor: colors.border, overflow: "hidden", alignItems: "center",
  },
  imgPlaceholder: { width: 80, height: 80, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  imgInitial: { color: "#fff", fontSize: 30, fontWeight: "800" },
  pname: { fontSize: 15, fontWeight: "700", color: colors.text },
  biz: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  price: { fontSize: 15, fontWeight: "800", color: colors.secondary, marginTop: 4 },
  addBtn: { backgroundColor: colors.primary, width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", marginRight: 12 },
  empty: { textAlign: "center", marginTop: 40, color: colors.textDisabled },
});

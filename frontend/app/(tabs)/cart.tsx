import { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Linking,
  ScrollView, Modal, TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Minus, Plus, Trash2, MessageCircle, ShoppingCart } from "lucide-react-native";
import { useCart, CartItem } from "../../src/contexts/CartContext";
import { colors } from "../../src/theme/colors";
import { api } from "../../src/api/client";
import { useAuth } from "../../src/contexts/AuthContext";

export default function Cart() {
  const { items, updateQty, remove, clearBusiness, total } = useCart();
  const { user } = useAuth();
  const [modalBiz, setModalBiz] = useState<string | null>(null);
  const [payment, setPayment] = useState<"Orange Money" | "Moov Money">("Orange Money");
  const [note, setNote] = useState("");

  // Group by business
  const groups: Record<string, CartItem[]> = {};
  items.forEach((i) => {
    groups[i.business_id] = groups[i.business_id] || [];
    groups[i.business_id].push(i);
  });

  async function checkout(bizId: string) {
    const groupItems = groups[bizId];
    if (!groupItems) return;
    try {
      const { data } = await api.post("/checkout", {
        business_id: bizId,
        items: groupItems.map((i) => ({
          product_id: i.product_id, name: i.name, price: i.price, quantity: i.quantity,
        })),
        payment_method: payment,
        customer_name: user?.name,
        customer_phone: user?.phone,
        note,
      });
      setModalBiz(null);
      setNote("");
      Alert.alert(
        `Commande #${data.id}`,
        "Nous allons ouvrir WhatsApp avec votre message pré-rempli. Finalisez le paiement directement avec le vendeur.",
        [
          { text: "Annuler", style: "cancel" },
          {
            text: "Ouvrir WhatsApp",
            onPress: () => {
              Linking.openURL(data.whatsapp_url);
              clearBusiness(bizId);
            },
          },
        ]
      );
    } catch (e: any) {
      Alert.alert("Erreur", e?.response?.data?.detail || "Impossible de créer la commande");
    }
  }

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.header}><Text style={styles.title}>Mon panier</Text></View>
        <View style={styles.empty} testID="empty-cart">
          <ShoppingCart size={60} color={colors.textDisabled} />
          <Text style={styles.emptyText}>Votre panier est vide</Text>
          <Text style={styles.emptySub}>Explorez la marketplace pour ajouter des produits</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Mon panier</Text>
        <Text style={styles.sub}>{items.length} article(s) · Total {total.toLocaleString()} FCFA</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {Object.entries(groups).map(([bizId, list]) => {
          const bizName = list[0].business_name;
          const subtotal = list.reduce((s, i) => s + i.price * i.quantity, 0);
          return (
            <View key={bizId} style={styles.group} testID={`cart-group-${bizId}`}>
              <Text style={styles.groupTitle}>{bizName}</Text>
              {list.map((i) => (
                <View key={i.product_id} style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pname}>{i.name}</Text>
                    <Text style={styles.pprice}>{i.price.toLocaleString()} FCFA</Text>
                  </View>
                  <View style={styles.qtyRow}>
                    <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQty(i.product_id, i.quantity - 1)}>
                      <Minus size={14} color={colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.qtyText}>{i.quantity}</Text>
                    <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQty(i.product_id, i.quantity + 1)}>
                      <Plus size={14} color={colors.text} />
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity onPress={() => remove(i.product_id)} style={styles.trash}>
                    <Trash2 size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
              <View style={styles.subTotalRow}>
                <Text style={styles.subTotalText}>Sous-total</Text>
                <Text style={styles.subTotalPrice}>{subtotal.toLocaleString()} FCFA</Text>
              </View>
              <TouchableOpacity
                testID={`checkout-${bizId}`}
                style={styles.waBtn}
                onPress={() => { setModalBiz(bizId); setNote(""); }}
              >
                <MessageCircle size={18} color="#fff" />
                <Text style={styles.waBtnText}>Commander via WhatsApp</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>

      <Modal visible={!!modalBiz} transparent animationType="slide" onRequestClose={() => setModalBiz(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Mode de paiement</Text>
            <Text style={styles.modalSub}>Le paiement se fait directement avec le vendeur</Text>
            <View style={styles.payRow}>
              {(["Orange Money", "Moov Money"] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  testID={`pay-${m}`}
                  style={[styles.payChip, payment === m && styles.payChipActive]}
                  onPress={() => setPayment(m)}
                >
                  <Text style={[styles.payText, payment === m && { color: "#fff" }]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.noteInput}
              placeholder="Note au vendeur (optionnel)"
              placeholderTextColor={colors.textDisabled}
              value={note}
              onChangeText={setNote}
              multiline
            />
            <TouchableOpacity
              testID="confirm-whatsapp"
              style={styles.confirmBtn}
              onPress={() => checkout(modalBiz!)}
            >
              <MessageCircle size={18} color="#fff" />
              <Text style={styles.confirmText}>Envoyer sur WhatsApp</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setModalBiz(null)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 26, fontWeight: "800", color: colors.text },
  sub: { color: colors.textSecondary, marginTop: 2 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 40 },
  emptyText: { fontSize: 18, fontWeight: "700", color: colors.text },
  emptySub: { color: colors.textSecondary, textAlign: "center" },
  group: { backgroundColor: "#fff", borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  groupTitle: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  pname: { fontWeight: "600", color: colors.text, fontSize: 14 },
  pprice: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 8, marginRight: 8 },
  qtyBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" },
  qtyText: { fontWeight: "700", color: colors.text, minWidth: 20, textAlign: "center" },
  trash: { padding: 4 },
  subTotalRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10, marginBottom: 10 },
  subTotalText: { color: colors.textSecondary, fontWeight: "600" },
  subTotalPrice: { fontWeight: "800", color: colors.text },
  waBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: colors.whatsapp, borderRadius: 12, paddingVertical: 14,
  },
  waBtnText: { color: "#fff", fontWeight: "700" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modal: { backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 12 },
  modalTitle: { fontSize: 20, fontWeight: "800", color: colors.text },
  modalSub: { color: colors.textSecondary, fontSize: 13 },
  payRow: { flexDirection: "row", gap: 10 },
  payChip: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: "center" },
  payChipActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  payText: { fontWeight: "700", color: colors.text },
  noteInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, minHeight: 70, textAlignVertical: "top", color: colors.text },
  confirmBtn: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.whatsapp, borderRadius: 12, paddingVertical: 14 },
  confirmText: { color: "#fff", fontWeight: "700" },
  cancelBtn: { alignItems: "center", paddingVertical: 10 },
  cancelText: { color: colors.textSecondary },
});

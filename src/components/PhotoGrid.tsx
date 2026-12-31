import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, Text, TextInput, View } from "react-native";
import { addFolder, addImages, fileOf, Note, removeNote } from "../lib/notes";
import { bold, c } from "../lib/theme";
import { Button, ui } from "./ui";

type Props = { code: string; term: string; parent: string; notes: Note[]; reload: () => void };

/** folders first, then photos shown as the photos themselves */
export default function PhotoGrid({ code, term, parent, notes, reload }: Props) {
  const [name, setName] = useState<string>();
  const [busy, setBusy] = useState(false);
  const here = notes.filter((x) => x.code === code && x.term === term && x.parent === parent && x.kind !== "doc")
    .sort((a, b) => Number(b.kind === "folder") - Number(a.kind === "folder"));
  const tile = { width: "31%" as const, aspectRatio: 1, borderRadius: 8, overflow: "hidden" as const, borderWidth: 1, borderColor: c.line, backgroundColor: c.soft };

  async function add() {
    setBusy(true);
    try {
      await addImages(code, term, parent);
    } catch (e) {
      Alert.alert("Couldn’t add those photos", (e as Error).message);
    } finally {
      setBusy(false);
      reload();
    }
  }
  async function create() {
    if (!name?.trim()) return Alert.alert("Give the folder a name.");
    await addFolder(code, term, parent, name.trim());
    setName(undefined);
    reload();
  }
  const remove = (x: Note) => Alert.alert(x.kind === "folder" ? `Delete “${x.name}”?` : "Delete this photo?",
    x.kind === "folder" ? "Everything inside it goes too." : undefined,
    [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => { removeNote(x.id).then(reload); } }]);

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: "2.5%", rowGap: 8 }}>
        {here.map((x) => x.kind === "folder" ? (
          <Pressable key={x.id} accessibilityLabel={`Folder ${x.name}`} style={[tile, { alignItems: "center", justifyContent: "center", padding: 4 }]}
            onPress={() => router.push({ pathname: "/folder", params: { code, term, parent: x.id, name: x.name } })} onLongPress={() => remove(x)}>
            <Text style={{ fontSize: 30 }}>📁</Text>
            <Text numberOfLines={2} style={{ fontFamily: bold, color: c.text, fontSize: 12, textAlign: "center" }}>{x.name}</Text>
          </Pressable>
        ) : (
          <Pressable key={x.id} accessibilityLabel="Photo" style={tile} onLongPress={() => remove(x)}
            onPress={() => router.push({ pathname: "/photo", params: { code, term, parent, id: x.id } })}>
            <Image source={{ uri: fileOf(x.id)?.uri }} resizeMethod="resize" style={{ width: "100%", height: "100%" }} />
          </Pressable>
        ))}
      </View>
      {here.length > 0 && <Text style={[ui.body, { fontSize: 12 }]}>Hold a photo or folder to delete it.</Text>}
      {busy ? <ActivityIndicator color={c.accent} /> : <Button label="+ Add photos" onPress={add} />}
      {name === undefined ? <Button label="+ New folder" onPress={() => setName("")} /> : (
        <>
          <TextInput style={ui.input} value={name} onChangeText={setName} autoFocus placeholder="Folder name" placeholderTextColor={c.muted} onSubmitEditing={create} />
          <Button label="Create folder" onPress={create} />
          <Text style={[ui.body, { textAlign: "center" }]} onPress={() => setName(undefined)}>Cancel</Text>
        </>
      )}
    </View>
  );
}

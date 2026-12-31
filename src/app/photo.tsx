import { useTheme } from "../lib/theme";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, FlatList, Image, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ui } from "../components/ui";
import { fileOf, loadNotes, Note } from "../lib/notes";

export default function Photo() {
  useTheme();
  const { code, term, parent = "", id } = useLocalSearchParams<{ code: string; term: string; parent?: string; id: string }>();
  const [photos, setPhotos] = useState<Note[]>([]);
  const [at, setAt] = useState(0);
  const list = useRef<FlatList<Note>>(null);
  const { width } = useWindowDimensions();
  useEffect(() => {
    loadNotes().then((all) => {
      const same = all.filter((x) => x.kind === "img" && x.code === code && x.term === term && x.parent === parent);
      setAt(Math.max(0, same.findIndex((x) => x.id === id)));
      setPhotos(same);
    });
  }, [code, term, parent, id]);

  const go = (i: number) => {
    if (i < 0 || i >= photos.length) return;
    list.current?.scrollToIndex({ index: i });
    setAt(i);
  };
  const zoom = async () => {
    try {
      await fileOf(photos[at].id)!.preview();
    } catch {
      Alert.alert("Couldn’t open that photo.");
    }
  };
  const control = (label: string, press: () => void, off = false) => (
    <Text accessibilityRole="button" style={[ui.title, { fontSize: 17, padding: 14, opacity: off ? 0.3 : 1 }]} onPress={press}>{label}</Text>
  );

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
      <Stack.Screen options={{ title: photos.length ? `${at + 1} of ${photos.length}` : "" }} />
      {photos.length > 0 && (
        <>
          <FlatList ref={list} data={photos} horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ flex: 1 }}
            initialScrollIndex={at} getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })} keyExtractor={(x) => x.id}
            onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <View style={{ width }}>
                <Image source={{ uri: fileOf(item.id)?.uri }} resizeMode="contain" style={{ flex: 1, width }} />
              </View>
            )} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            {control("‹ Prev", () => go(at - 1), at === 0)}
            {control("Zoom", zoom)}
            {control("Next ›", () => go(at + 1), at === photos.length - 1)}
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

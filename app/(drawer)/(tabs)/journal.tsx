import React, { useRef, useState } from "react";
import { ActivityIndicator, TextInput } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { useTheme } from "@/context/AppTheme";

export default function Journal() {
  const entries = useQuery(api.reflections.journal);
  const create = useMutation(api.reflections.createEntry);
  const edit = useMutation(api.reflections.editEntry);
  const remove = useMutation(api.reflections.deleteEntry);
  const { theme } = useTheme();
  const [editing, setEditing] = useState<Id<"journals"> | "new" | null>(null);
  const [draft, setDraft] = useState("");
  const [original, setOriginal] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  function close() { setEditing(null); setDraft(""); setOriginal(""); setConfirmDelete(false); setDiscard(false); setError(""); }
  function open(id: Id<"journals"> | "new", text = "") { setEditing(id); setDraft(text); setOriginal(text); }
  async function commit(deleting = false) {
    if (!editing || lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      if (deleting && editing !== "new") await remove({ id: editing });
      else if (editing === "new") await create({ text: draft });
      else await edit({ id: editing, text: draft });
      close();
    } catch { setError(deleting ? "Couldn’t delete the entry. Try again." : "Couldn’t save the entry. Your writing is still here."); }
    finally { setBusy(false); lock.current = false; }
  }
  return <Screen title={editing ? "Journal entry" : "Journal"} tab>
    {editing ? <>
      <TextInput accessibilityLabel="Journal entry" multiline textAlignVertical="top" value={draft}
        onChangeText={setDraft} editable={!busy} maxLength={6000}
        placeholder="What’s on your mind?" placeholderTextColor={theme.secondaryText}
        style={{ minHeight: 200, borderWidth: 1, borderColor: theme.secondaryText, borderRadius: 8, padding: 12, color: theme.primaryText, fontSize: 17 }} />
      {!!error && <Copy alert>{error}</Copy>}
      {discard ? <>
        <Copy>Discard your unsaved changes?</Copy>
        <Action label="Discard changes" onPress={close} />
        <Action subtle label="Keep writing" onPress={() => setDiscard(false)} />
      </> : confirmDelete ? <>
        <Copy>Delete this entry permanently?</Copy>
        <Action label={busy ? "Deleting…" : "Yes, delete entry"} disabled={busy} onPress={() => void commit(true)} />
        <Action subtle label="Keep entry" disabled={busy} onPress={() => setConfirmDelete(false)} />
      </> : <>
        <Action label={busy ? "Saving…" : "Save entry"} disabled={busy || !draft.trim()} onPress={() => void commit()} />
        <Action subtle label="Back to journal" disabled={busy} onPress={() => draft === original ? close() : setDiscard(true)} />
        {editing !== "new" && <Action subtle label="Delete entry" disabled={busy} onPress={() => setConfirmDelete(true)} />}
      </>}
    </> : <>
      <Action label="New entry" onPress={() => open("new")} />
      {entries === undefined ? <ActivityIndicator accessibilityLabel="Loading entries" />
        : entries.length === 0 ? <Copy>Your journal is empty. Start whenever you’re ready.</Copy>
        : entries.map((row) => <Action key={row._id} subtle label={new Date(row.timestamp).toLocaleDateString() + " · " + row.text.trim().split("\n")[0].slice(0, 96)} onPress={() => open(row._id, row.text)} />)}
    </>}
  </Screen>;
}

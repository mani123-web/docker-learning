import "./App.css";
import { Editor } from "@monaco-editor/react";
import { MonacoBinding } from "y-monaco";
import { useRef, useMemo, useState, useEffect } from "react";
import * as Y from "yjs";
import { SocketIOProvider } from "y-socket.io";

function App() {
  const editorRef = useRef(null);
  const [username, setUsername] = useState(() => {
    return new URLSearchParams(window.location.search).get("username") || "";
  });
  const [user, setUser] = useState([]);
  const [isEditorReady, setIsEditorReady] = useState(false); // ✅ new
  const ydoc = useMemo(() => new Y.Doc(), []);
  const yText = useMemo(() => ydoc.getText("monaco"), [ydoc]);

  const handleMount = (editor) => {
    editorRef.current = editor;
    setIsEditorReady(true); // ✅ triggers useEffect
  };

  const handleJoin = (e) => {
    e.preventDefault();
    setUsername(e.target.username.value);
    window.history.pushState({}, "", "?username=" + e.target.username.value);
  };

  useEffect(() => {
    if (!username || !isEditorReady) return; // ✅ both must be ready

    const provider = new SocketIOProvider(
      "/",
      "monaco",
      ydoc,
      { autoConnect: true }
    );

    provider.awareness.setLocalStateField("user", { username });
// ✅ run immediately so current user shows up right away
const updateUsers = () => {
  const states = Array.from(provider.awareness.getStates().values());
  setUser(
    states
      .filter((state) => Boolean(state.user))
      .map((state) => state.user.username)
  );
};

updateUsers();
    provider.awareness.on("change", updateUsers);

    function handleBeforeUnload() {
      provider.awareness.setLocalStateField("user", null);
    }
    window.addEventListener("beforeunload", handleBeforeUnload);

    const monacoBinding = new MonacoBinding(
      yText,
      editorRef.current.getModel(),
      new Set([editorRef.current]),
      provider.awareness
    );

    return () => {
      monacoBinding.destroy();
      provider.disconnect();
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [username, isEditorReady, ydoc, yText]); // ✅ isEditorReady in deps

  if (!username) {
    return (
      <main className="h-screen w-full bg-gray-950 flex gap-4 p-4 items-center justify-center">
        <form onSubmit={handleJoin} className="flex flex-col gap-4">
          <input
            className="bg-gray-800 text-white rounded-lg p-2 w-full"
            type="text"
            placeholder="username"
            name="username"
          />
          <button className="bg-gray-800 text-white rounded-lg p-2 w-full">
            join
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="h-screen w-full bg-gray-950 text-white flex gap-3 p-3">
      <aside className="h-full w-1/4 bg-gray-700 rounded-lg">
        <h2 className="text-2xl font-bold p-4 border-b border-gray-500">Users</h2>
        <ul className="p-4">
          {user.map((u, index) => (
            <li key={index} className="p-2 bg-gray-800 text-white rounded mb-2">
              {u}
            </li>
          ))}
        </ul>
      </aside>
      <section className="w-3/4 bg-neutral-800 rounded-lg overflow-hidden">
        <Editor
          height="100%"
          defaultLanguage="javascript"
          defaultValue="//some comment"
          theme="vs-dark"
          onMount={handleMount}
        />
      </section>
    </main>
  );
}

export default App;
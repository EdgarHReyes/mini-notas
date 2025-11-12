// Importaciones necesarias de React y React Native
// Importa los módulos principales de React y componentes de React Native
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, SafeAreaView, StatusBar as RNStatusBar, Text, TextInput, useColorScheme, View } from 'react-native';
// Importa AsyncStorage para guardar datos localmente en el dispositivo
import AsyncStorage from '@react-native-async-storage/async-storage';

// Definición del tipo para una nota
// Define el tipo de dato para una nota
type Note = {
  id: string;        // Identificador único de la nota
  title: string;     // Título de la nota
  body: string;      // Contenido de la nota
  updatedAt: number; // Fecha de última actualización (timestamp)
};

// Clave para almacenar las notas en AsyncStorage
// Clave utilizada para guardar y recuperar las notas en AsyncStorage
const STORAGE_KEY = 'mini-notes:v1';

// Componente principal de la aplicación
export default function App() {
  // Obtiene el esquema de color del sistema (claro u oscuro)
  const scheme = useColorScheme();
  // Determina si el tema es oscuro
  const isDark = scheme === 'dark';

  // --- ESTADOS DE LA APLICACIÓN ---
  // Estado para almacenar todas las notas
  const [notes, setNotes] = useState<Note[]>([]);
  // Estado para el texto de búsqueda
  const [query, setQuery] = useState('');
  // Estado para mostrar u ocultar el modal de edición/creación
  const [modalVisible, setModalVisible] = useState(false);
  // Estado para la nota que se está editando (null si es nueva)
  const [editing, setEditing] = useState<Note | null>(null);
  // Estado para el título de la nota en el modal
  const [title, setTitle] = useState('');
  // Estado para el cuerpo de la nota en el modal
  const [body, setBody] = useState('');
  // Referencia al campo de texto del cuerpo para poder enfocarlo desde el código
  const bodyRef = useRef<TextInput>(null);

  // --- EFECTOS SECUNDARIOS ---
  // Carga las notas almacenadas localmente cuando la app inicia
  useEffect(() => {
    (async () => {
      try {
        // Obtiene las notas guardadas en AsyncStorage
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          // Parsea el JSON y lo convierte en un arreglo de notas
          const parsed: Note[] = JSON.parse(raw);
          // Ordena las notas por fecha de actualización (más recientes primero)
          setNotes(parsed.sort((a,b)=>b.updatedAt-a.updatedAt));
        }
      } catch (e) {
        // Si ocurre un error, lo muestra en consola
        console.warn('Error loading notes', e);
      }
    })();
  }, []);

  // --- FUNCIONES PRINCIPALES ---
  // Guarda la lista de notas en el estado y en AsyncStorage
  const save = async (next: Note[]) => {
    // Ordena las notas por fecha antes de guardarlas en el estado
    setNotes(next.sort((a,b)=>b.updatedAt-a.updatedAt));
    try {
      // Guarda las notas en AsyncStorage como string
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      // Si ocurre un error al guardar, lo muestra en consola
      console.warn('Error saving notes', e);
    }
  };

  // Abre el modal para crear una nueva nota
  const openCreate = () => {
    setEditing(null);      // No hay nota en edición
    setTitle('');          // Limpia el título
    setBody('');           // Limpia el cuerpo
    setModalVisible(true); // Muestra el modal
    // Enfoca el campo del cuerpo después de un breve retardo
    setTimeout(()=>bodyRef.current?.focus(), 100);
  };

  // Abre el modal para editar una nota existente
  const openEdit = (n: Note) => {
    setEditing(n);         // Establece la nota a editar
    setTitle(n.title);     // Carga el título de la nota
    setBody(n.body);       // Carga el cuerpo de la nota
    setModalVisible(true); // Muestra el modal
    // Enfoca el campo del cuerpo después de un breve retardo
    setTimeout(()=>bodyRef.current?.focus(), 100);
  };

  // Se ejecuta al guardar una nota (nueva o editada)
  const onSubmit = () => {
    const now = Date.now(); // Obtiene la fecha/hora actual
    // Si el título y el cuerpo están vacíos, simplemente cierra el modal
    if ((title.trim() === '' && body.trim() === '')) {
      setModalVisible(false);
      return;
    }
    if (editing) {
      // Si se está editando, actualiza la nota existente
      const upd = notes.map(n => n.id === editing.id ? { ...n, title: title.trim(), body: body.trim(), updatedAt: now } : n);
      save(upd);
    } else {
      // Si es una nota nueva, la crea con un ID único
      const id = Math.random().toString(36).slice(2); // Genera un id aleatorio
      const n: Note = { id, title: title.trim(), body: body.trim(), updatedAt: now };
      save([n, ...notes]);
    }
    setModalVisible(false); // Cierra el modal
  };

  // Muestra una alerta de confirmación para eliminar una nota
  const confirmDelete = (id: string) => {
    Alert.alert(
      'Eliminar nota', // Título de la alerta
      '¿Seguro que deseas eliminar esta nota?', // Mensaje
      [
        { text: 'Cancelar', style: 'cancel' }, // Botón cancelar
        // Botón eliminar, ejecuta la función para borrar la nota
        { text: 'Eliminar', style: 'destructive', onPress: () => save(notes.filter(n => n.id !== id)) },
      ]
    );
  };

  // --- MEMOIZACIÓN ---
  // Filtra las notas según el texto de búsqueda (query)
  // Solo se recalcula si cambian las notas o la búsqueda
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase(); // Normaliza la búsqueda
    if (!q) return notes; // Si no hay búsqueda, muestra todas
    // Devuelve solo las notas cuyo título o cuerpo coincidan con la búsqueda
    return notes.filter(n =>
      n.title.toLowerCase().includes(q) ||
      n.body.toLowerCase().includes(q)
    );
  }, [notes, query]);

  // --- TEMA ---
  // Paleta de colores que cambia según el tema del sistema
  const theme = {
    bg: isDark ? '#0B0B0C' : '#FFFFFF',         // Fondo principal
    card: isDark ? '#151518' : '#F4F4F5',      // Fondo de tarjetas/notas
    text: isDark ? '#F5F5F7' : '#111113',      // Color de texto principal
    sub: isDark ? '#B3B3B8' : '#5A5A66',       // Color de texto secundario
    primary: isDark ? '#4F46E5' : '#4F46E5',   // Color primario (botones)
    border: isDark ? '#2A2A31' : '#E5E5EA',    // Color de bordes
    inputBg: isDark ? '#1B1B20' : '#FFFFFF',   // Fondo de inputs
  };

  // --- RENDERIZADO DE ITEMS ---
  // Función que renderiza cada nota en la lista
  const renderItem = ({ item }: { item: Note }) => (
    <Pressable
      // Evento: al presionar una nota, abre el modal de edición
      onPress={() => openEdit(item)}
      // Evento: al mantener presionada una nota, pregunta si desea eliminarla
      onLongPress={() => confirmDelete(item.id)}
      style={{ backgroundColor: theme.card, padding: 14, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: theme.border }}
    >
      {/* Muestra el título de la nota o un texto por defecto */}
      <Text style={{ color: theme.text, fontSize: 16, fontWeight: '600' }} numberOfLines={1}>
        {item.title || '(Sin título)'}
      </Text>
      {/* Muestra el cuerpo de la nota o un guion si está vacío */}
      <Text style={{ color: theme.sub, marginTop: 6 }} numberOfLines={2}>
        {item.body || '—'}
      </Text>
      {/* Muestra la fecha de última actualización */}
      <Text style={{ color: theme.sub, marginTop: 8, fontSize: 12 }}>
        {new Date(item.updatedAt).toLocaleString()}
      </Text>
    </Pressable>
  );

  // --- RENDERIZADO DEL COMPONENTE PRINCIPAL ---
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* Barra de estado superior (ajusta color según tema) */}
      <RNStatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Cabecera: título y campo de búsqueda */}
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6, borderBottomWidth: 1, borderColor: theme.border }}>
        {/* Título de la app */}
        <Text style={{ color: theme.text, fontSize: 24, fontWeight: '700' }}>Mini Notas</Text>
        {/* Input para buscar notas */}
        <TextInput
          placeholder="Buscar..."
          placeholderTextColor={theme.sub}
          value={query}
          // Evento: se ejecuta al escribir en el campo de búsqueda
          onChangeText={setQuery}
          style={{
            marginTop: 10,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 10,
            backgroundColor: theme.inputBg,
            color: theme.text,
            borderWidth: 1,
            borderColor: theme.border
          }}
        />
      </View>

      {/* Lista de notas filtradas */}
      <FlatList
        data={filtered}
        keyExtractor={(n) => n.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 80 }}>
            {/* Mensaje cuando no hay notas */}
            <Text style={{ color: theme.sub }}>No hay notas. Crea una con el botón +</Text>
          </View>
        }
      />

      {/* Botón flotante para crear una nueva nota */}
      <Pressable
        // Evento: al presionar el botón flotante, abre el modal para crear una nota
        onPress={openCreate}
        style={{
          position: 'absolute',
          right: 20,
          bottom: 30,
          backgroundColor: theme.primary,
          width: 56,
          height: 56,
          borderRadius: 28,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
          elevation: 4
        }}
      >
        {/* Símbolo + para crear */}
        <Text style={{ color: 'white', fontSize: 28, marginTop: -2 }}>＋</Text>
      </Pressable>

      {/* Modal para crear o editar una nota */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        // Evento: al intentar cerrar el modal (por ejemplo, botón atrás en Android)
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
          {/* Barra superior del modal */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderColor: theme.border }}>
            {/* Botón para cerrar el modal */}
            <Pressable
              // Evento: al presionar el botón "Cerrar", oculta el modal
              onPress={() => setModalVisible(false)}
              style={{ padding: 8 }}
            >
              <Text style={{ color: theme.primary, fontSize: 16 }}>Cerrar</Text>
            </Pressable>
            {/* Título del modal: editar o nueva nota */}
            <Text style={{ color: theme.text, fontSize: 16, fontWeight: '700' }}>{editing ? 'Editar nota' : 'Nueva nota'}</Text>
            {/* Botón para guardar la nota */}
            <Pressable
              // Evento: al presionar el botón "Guardar", guarda la nota
              onPress={onSubmit}
              style={{ padding: 8 }}
            >
              <Text style={{ color: theme.primary, fontSize: 16 }}>Guardar</Text>
            </Pressable>
          </View>
          {/* Contenido del modal */}
          <View style={{ padding: 16, gap: 10, flex: 1 }}>
            {/* Campo de texto para el título de la nota */}
            <TextInput
              placeholder="Título"
              placeholderTextColor={theme.sub}
              value={title}
              // Evento: al escribir en el campo de título
              onChangeText={setTitle}
              style={{
                fontSize: 18,
                fontWeight: '600',
                color: theme.text,
                borderBottomWidth: 1,
                borderColor: theme.border,
                paddingBottom: 8
              }}
              returnKeyType="next"
              // Evento: al presionar "siguiente" en el teclado, enfoca el campo del cuerpo
              onSubmitEditing={() => bodyRef.current?.focus()}
            />
            {/* Campo de texto para el cuerpo de la nota */}
            <TextInput
              ref={bodyRef}
              placeholder="Escribe tu nota..."
              placeholderTextColor={theme.sub}
              value={body}
              // Evento: al escribir en el campo del cuerpo de la nota
              onChangeText={setBody}
              style={{
                flex: 1,
                color: theme.text,
                textAlignVertical: 'top',
                paddingTop: 8
              }}
              multiline
            />
            {/* Botón para eliminar la nota, solo si se está editando */}
            {editing && (
              <Pressable
                // Evento: al presionar el botón "Eliminar nota", pregunta si desea eliminar la nota actual
                onPress={() => confirmDelete(editing.id)}
                style={{
                  backgroundColor: isDark ? '#3A1214' : '#FDE8EA',
                  padding: 12,
                  borderRadius: 10,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: isDark ? '#5C1B20' : '#F8CBD0'
                }}
              >
                <Text style={{ color: isDark ? '#F9D0D3' : '#9F1D2E' }}>Eliminar nota</Text>
              </Pressable>
            )}
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
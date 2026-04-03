import { db } from "./firebase"
import { collection, doc, setDoc, getDocs, deleteDoc } from "firebase/firestore"

export interface DateNote {
  date: string
  notes: string[]
}

const COLLECTION_NAME = "calendar-notes"

export async function loadNotesFromFirebase(): Promise<Map<string, string[]>> {
  try {
    const notesCollection = collection(db, COLLECTION_NAME)
    const snapshot = await getDocs(notesCollection)
    
    const notesMap = new Map<string, string[]>()
    snapshot.forEach((doc) => {
      const data = doc.data()
      if (data.notes && Array.isArray(data.notes)) {
        notesMap.set(doc.id, data.notes)
      }
    })
    
    return notesMap
  } catch (error) {
    console.error("Error loading notes from Firebase:", error)
    throw error
  }
}

export async function saveNoteToFirebase(date: string, notes: string[]) {
  try {
    const noteRef = doc(db, COLLECTION_NAME, date)
    
    if (notes.length === 0) {
      await deleteDoc(noteRef)
    } else {
      await setDoc(noteRef, { notes, updatedAt: new Date().toISOString() })
    }
  } catch (error) {
    console.error("Error saving note to Firebase:", error)
    throw error
  }
}

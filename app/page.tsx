'use client';

import { useState, useEffect } from 'react';
import { Login } from '@/components/login';
import { Calendar } from '@/components/calendar';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { loadNotesFromFirebase, saveNoteToFirebase } from '@/lib/storage';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Trash2, LogOut, Loader2 } from 'lucide-react';

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [notes, setNotes] = useState<Map<string, string[]>>(new Map());
  const [currentNote, setCurrentNote] = useState('');
  const [mounted, setMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setMounted(true);
    loadInitialNotes();
  }, []);

  const loadInitialNotes = async () => {
    setIsLoading(true);
    try {
      const firebaseNotes = await loadNotesFromFirebase();
      setNotes(firebaseNotes);
    } catch (error) {
      console.error("Error loading notes:", error);
      setNotes(new Map());
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setSelectedDate(null);
    setCurrentNote('');
  };

  if (!mounted) {
    return null;
  }

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  const selectedDateString = selectedDate
    ? selectedDate.toISOString().split('T')[0]
    : null;
  const selectedDateNotes = selectedDateString
    ? notes.get(selectedDateString) || []
    : [];

  const addNote = async () => {
    if (!selectedDateString || !currentNote.trim()) return;

    const newNotes = new Map(notes);
    const existingNotes = newNotes.get(selectedDateString) || [];
    const updatedNotes = [...existingNotes, currentNote.trim()];
    newNotes.set(selectedDateString, updatedNotes);

    setNotes(newNotes);
    setCurrentNote('');

    setIsSaving(true);
    try {
      await saveNoteToFirebase(selectedDateString, updatedNotes);
    } catch (error) {
      console.error("Error saving note:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteNote = async (dateString: string, noteIndex: number) => {
    const newNotes = new Map(notes);
    const dateNotes = newNotes.get(dateString) || [];
    const updatedNotes = dateNotes.filter((_, index) => index !== noteIndex);

    if (updatedNotes.length === 0) {
      newNotes.delete(dateString);
    } else {
      newNotes.set(dateString, updatedNotes);
    }

    setNotes(newNotes);

    setIsSaving(true);
    try {
      await saveNoteToFirebase(dateString, updatedNotes);
    } catch (error) {
      console.error("Error deleting note:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const markedDates = new Set(notes.keys());

  const allNotesEntries = Array.from(notes.entries()).sort(
    (a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime(),
  );

  if (!mounted) {
    return null;
  }

  if (isLoading) {
    return (
      <div className='min-h-screen bg-background flex items-center justify-center'>
        <div className='text-center space-y-4'>
          <Loader2 className='h-8 w-8 animate-spin mx-auto text-primary' />
          <p className='text-muted-foreground'>Carregando suas anotações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-background p-4 md:p-8'>
      <div className='max-w-6xl mx-auto'>
        <div className='flex items-center justify-between mb-8'>
          <div className='flex items-center gap-3'>
            <h1 className='text-3xl font-bold'>Calendar Mark</h1>
            {isSaving && (
              <div className='flex items-center gap-2 text-sm text-muted-foreground'>
                <Loader2 className='h-4 w-4 animate-spin' />
                <span>Salvando...</span>
              </div>
            )}
          </div>
          <Button variant='outline' onClick={handleLogout} className='gap-2'>
            <LogOut className='h-4 w-4' />
            Sair
          </Button>
        </div>

        <Tabs defaultValue='calendar' className='w-full'>
          <TabsList className='grid w-full max-w-md mx-auto grid-cols-2 mb-8'>
            <TabsTrigger value='calendar'>Calendário</TabsTrigger>
            <TabsTrigger value='notes'>Todas as Notas</TabsTrigger>
          </TabsList>

          <TabsContent value='calendar' className='space-y-6'>
            <div className='grid md:grid-cols-2 gap-6'>
              <Card>
                <CardHeader>
                  <CardTitle>Selecione uma Data</CardTitle>
                  <CardDescription>
                    Clique em uma data para adicionar ou ver anotações
                  </CardDescription>
                </CardHeader>
                <CardContent className='flex justify-center'>
                  <Calendar
                    selectedDate={selectedDate}
                    onSelectDate={setSelectedDate}
                    markedDates={markedDates}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>
                    {selectedDate
                      ? format(selectedDate, "d 'de' MMMM 'de' yyyy", {
                          locale: ptBR,
                        })
                      : 'Nenhuma data selecionada'}
                  </CardTitle>
                  <CardDescription>
                    {selectedDate
                      ? 'Adicione ou visualize anotações para esta data'
                      : 'Selecione uma data no calendário'}
                  </CardDescription>
                </CardHeader>
                <CardContent className='space-y-4'>
                  {selectedDate && (
                    <>
                      <div className='space-y-2'>
                        <Textarea
                          placeholder='Digite sua anotação aqui...'
                          value={currentNote}
                          onChange={(e) => setCurrentNote(e.target.value)}
                          rows={4}
                        />
                        <Button onClick={addNote} className='w-full'>
                          Adicionar Anotação
                        </Button>
                      </div>

                      {selectedDateNotes.length > 0 && (
                        <div className='space-y-2'>
                          <h3 className='font-semibold text-sm'>
                            Anotações desta data:
                          </h3>
                          <div className='space-y-2'>
                            {selectedDateNotes.map((note, index) => (
                              <div
                                key={index}
                                className='p-3 bg-muted rounded-md text-sm flex justify-between items-start gap-2'
                              >
                                <p className='flex-1 whitespace-pre-wrap break-words'>
                                  {note}
                                </p>
                                <Button
                                  variant='ghost'
                                  size='icon'
                                  className='h-8 w-8 flex-shrink-0'
                                  onClick={() =>
                                    deleteNote(selectedDateString!, index)
                                  }
                                >
                                  <Trash2 className='h-4 w-4' />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value='notes'>
            <Card>
              <CardHeader>
                <CardTitle>Todas as Anotações</CardTitle>
                <CardDescription>
                  Visualize e gerencie todas as suas anotações por data
                </CardDescription>
              </CardHeader>
              <CardContent>
                {allNotesEntries.length === 0 ? (
                  <p className='text-center text-muted-foreground py-8'>
                    Nenhuma anotação ainda. Selecione uma data no calendário
                    para começar.
                  </p>
                ) : (
                  <div className='space-y-6'>
                    {allNotesEntries.map(([dateString, dateNotes]) => {
                      const date = new Date(dateString + 'T00:00:00');
                      return (
                        <div key={dateString} className='space-y-2'>
                          <h3 className='font-semibold text-lg'>
                            {format(date, "d 'de' MMMM 'de' yyyy", {
                              locale: ptBR,
                            })}
                          </h3>
                          <div className='space-y-2 pl-4'>
                            {dateNotes.map((note, index) => (
                              <div
                                key={index}
                                className='p-3 bg-muted rounded-md text-sm flex justify-between items-start gap-2'
                              >
                                <p className='flex-1 whitespace-pre-wrap break-words'>
                                  {note}
                                </p>
                                <Button
                                  variant='ghost'
                                  size='icon'
                                  className='h-8 w-8 flex-shrink-0'
                                  onClick={() => deleteNote(dateString, index)}
                                >
                                  <Trash2 className='h-4 w-4' />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

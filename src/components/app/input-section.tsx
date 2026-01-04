'use client'

import type { Dispatch, SetStateAction } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader } from "@/components/ui/loader";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ConceptTable } from '@/app/page';
import { BookText, Table as TableIcon } from 'lucide-react';

interface InputSectionProps {
  inputText: string;
  setInputText: Dispatch<SetStateAction<string>>;
  handleGenerateTable: () => void;
  isLoadingTable: boolean;
  conceptTable: ConceptTable | null;
}

export function InputSection({
  inputText,
  setInputText,
  handleGenerateTable,
  isLoadingTable,
  conceptTable,
}: InputSectionProps) {
  const tableHeaders = conceptTable && conceptTable.length > 0 ? Object.keys(conceptTable[0]) : [];

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="bg-accent/30 p-2 rounded-md">
              <BookText className="w-6 h-6 text-accent-foreground" />
            </div>
            <div>
              <CardTitle>1. Input Text</CardTitle>
              <CardDescription>Paste your text below to get started.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Enter a paragraph, an article, or any text here..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="min-h-[150px] text-base"
          />
          <Button onClick={handleGenerateTable} disabled={isLoadingTable} className="w-full">
            {isLoadingTable ? <Loader className="mr-2" /> : <TableIcon className="mr-2" />}
            Generate Concept Table
          </Button>
        </CardContent>
      </Card>
      
      {isLoadingTable && !conceptTable && (
        <Card>
          <CardHeader>
            <CardTitle>Generating Table...</CardTitle>
          </CardHeader>
          <CardContent className='flex justify-center items-center h-32'>
            <Loader className="w-8 h-8" />
          </CardContent>
        </Card>
      )}

      {conceptTable && (
        <Card>
          <CardHeader>
             <CardTitle>Concept Table</CardTitle>
             <CardDescription>Key concepts and their relationships from your text.</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-72 w-full rounded-md border">
              <Table>
                <TableHeader className='bg-muted/50'>
                  <TableRow>
                    {tableHeaders.map((header) => (
                      <TableHead key={header}>{header}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {conceptTable.map((row, index) => (
                    <TableRow key={index}>
                      {tableHeaders.map((header) => (
                        <TableCell key={header}>{row[header]}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

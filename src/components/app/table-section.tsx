'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader } from "@/components/ui/loader";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ConceptTable } from '@/app/page';

interface TableSectionProps {
  isLoadingTable: boolean;
  conceptTable: ConceptTable | null;
}

export function TableSection({
  isLoadingTable,
  conceptTable,
}: TableSectionProps) {
  const tableHeaders = conceptTable && conceptTable.length > 0 ? Object.keys(conceptTable[0]) : [];

  const showLoading = isLoadingTable && !conceptTable;
  const showTable = conceptTable && conceptTable.length > 0;

  if (!showLoading && !showTable) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
          <CardTitle>2. Concept Table</CardTitle>
          <CardDescription>Key concepts and their relationships from your text.</CardDescription>
      </CardHeader>
      <CardContent>
        {showLoading && (
          <div className='flex justify-center items-center h-48'>
            <Loader className="w-8 h-8" />
          </div>
        )}
        {showTable && (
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
        )}
      </CardContent>
    </Card>
  )
}

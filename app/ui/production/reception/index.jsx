"use client";

import React, { useState, useEffect } from 'react'
import ProtectedRoute from '../../protection/ProtectedRoute';
import { ROLES } from "@/lib/permissions";
import { Inbox, CheckCircle2, Clock, MoreHorizontal, PlusCircle, Layers, Settings, Search } from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchData } from '@/app/_utils/api';
import { TableRowsSkeleton } from "@/components/ui/skeletons";
import {
    Pagination,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from '@/components/ui/button';
import PaginationContent from '@/components/ui/pagination-content';
import Link from 'next/link';
import ModificationForm from './modification_form';
const DEFAULT_RECEPTIONS = [
    {
        id: "LOT-2026-001",
        societe: "SOGESTAL Ngozi",
        sdls: ["SDL Ngozi", "SDL Gitega"],
        dateTransfert: "2026-05-14",
        dateReception: "2026-05-15",
        poidsNet: 15000.00,
        status: "confirmé",
    },
    {
        id: "LOT-003",
        societe: "COCOCA",
        sdls: ["SDL Muramvya", "SDL Karusi"],
        dateTransfert: "2025-05-22",
        dateReception: "-",
        poidsNet: 8850.00,
        status: "en attente",
    },
    {
        id: "LOT-004",
        societe: "SOGESTAL Kayanza",
        sdls: ["SDL Muramvya"],
        dateTransfert: "2025-05-23",
        dateReception: "2025-05-24",
        poidsNet: 4720.00,
        status: "confirmé",
    },
];

export default function ReceptionPage() {
    const [activeTab, setActiveTab] = useState("all");
    const [receptionsEnAttenteList, setReceptionsEnAttenteList] = useState([]);
    const [receptionsConfirmeList, setReceptionsConfirmeList] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showDateReception, setShowDateReception] = useState("");
    const [search, setSearch] = useState("");
    // Pagination state
    const [totalCount, setTotalCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(5);
    const [pointer, setPointer] = useState(0);

    const handleTabChange = (val) => {
        setActiveTab(val);
        setPointer(0);
        setCurrentPage(1);
    };

    const loadDataForTab = async (tab) => {
        setLoading(true);
        try {
            if (tab === "all") {
                const [pendingRes, confirmedRes] = await Promise.all([
                    fetchData("get", `cafe/transfert_sdl_usine/`, { params: { est_confirme: false, offset: pointer, limit: limit, search: search } }),
                    fetchData("get", `cafe/transfert_sdl_usine/`, { params: { est_confirme: true, offset: pointer, limit: limit, search: search } })
                ]);
                const pendingMapped = pendingRes?.results?.map((item) => ({
                    id: item?.id,
                    societe: item?.sdl?.societe?.nom_societe || "Inconnu",
                    sdls: item?.sdl?.sdl_nom || [],
                    dateTransfert: item?.transfer_date || "-",
                    dateReception: "-",
                    poidsNet: item?.total_parche || 0,
                    usine: item?.usine_deparchage?.usine_name || "-",
                    status: "en attente",
                })) || [];

                const confirmedMapped = confirmedRes?.results?.map((item) => ({
                    id: item?.id,
                    societe: item?.sdl?.societe?.nom_societe || "Inconnu",
                    sdls: item?.sdl?.sdl_nom || [],
                    dateTransfert: item?.transfer_date || "-",
                    dateReception: item?.date_reception ? new Date(item.date_reception).toISOString().split('T')[0] : "-",
                    poidsNet: item?.total_parche || 0,
                    usine: item?.usine_deparchage?.usine_name || "-",
                    status: "confirmé",
                })) || [];

                setReceptionsEnAttenteList(pendingMapped);
                setReceptionsConfirmeList(confirmedMapped);
                setTotalCount((pendingRes?.count || 0) + (confirmedRes?.count || 0));
            } else if (tab === "en attente") {
                const pendingRes = await fetchData("get", `cafe/transfert_sdl_usine/`, { params: { est_confirme: false, offset: pointer, limit: limit, search: search } });
                const pendingMapped = pendingRes?.results?.map((item) => ({
                    id: item?.id,
                    societe: item?.sdl?.societe?.nom_societe || "Inconnu",
                    sdls: item?.sdl?.sdl_nom || [],
                    dateTransfert: item?.transfer_date || "-",
                    dateReception: "-",
                    poidsNet: item?.total_parche || 0,
                    usine: item?.usine_deparchage?.usine_name || "-",
                    status: "en attente",
                })) || [];
                setReceptionsEnAttenteList(pendingMapped);
                setTotalCount(pendingRes?.count || 0);
            } else if (tab === "confirmé") {
                const confirmedRes = await fetchData("get", `cafe/transfert_sdl_usine/`, { params: { est_confirme: true, offset: pointer, limit: limit, search: search } });
                const confirmedMapped = confirmedRes?.results?.map((item) => ({
                    id: item?.id,
                    societe: item?.sdl?.societe?.nom_societe || "Inconnu",
                    sdls: item?.sdl?.sdl_nom || [],
                    dateTransfert: item?.transfer_date || "-",
                    dateReception: item?.date_reception ? new Date(item.date_reception).toISOString().split('T')[0] : "-",
                    poidsNet: item?.total_parche || 0,
                    usine: item?.usine_deparchage?.usine_name || "-",
                    status: "confirmé",
                })) || [];
                setReceptionsConfirmeList(confirmedMapped);
                setTotalCount(confirmedRes?.count || 0);
            }
        } catch (error) {
            console.error(`Error fetching data for tab ${tab}:`, error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDataForTab(activeTab);
    }, [activeTab, pointer, limit, search]);

    const onPageChange = (pageNumber) => {
        setCurrentPage(pageNumber);
        setPointer((pageNumber - 1) * limit);
    };

    const onLimitChange = (newLimit) => {
        setLimit(newLimit);
        setPointer(0);
        setCurrentPage(1);
    };
    const handleRejeter = (lot) => {
        console.log(lot);
    };
    const [detailData, setDetailData] = useState([]);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const handleModifier = (lot) => {
        setDetailData(lot);
        setShowDetailModal(true);
        console.log(lot);
    };

    const filteredReceptions = activeTab === "all"
        ? [...receptionsEnAttenteList, ...receptionsConfirmeList]
        : activeTab === "en attente"
            ? receptionsEnAttenteList
            : receptionsConfirmeList;

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-6 animate-in fade-in duration-300">

            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Inbox className="h-8 w-8 text-primary" /> Réception
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        Enregistrement et pesée des nouveaux lots de café déparché en provenance des Stations de Lavage (SDL).
                    </p>
                </div>
            </div>

            <div className="w-full bg-card rounded-md p-2">
                <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
                    <TabsList className="flex w-full overflow-x-auto justify-start h-10 p-1 bg-slate-100 dark:bg-slate-900 select-none mb-4 gap-1">
                        <TabsTrigger value="all" className="flex items-center gap-1.5 px-3 py-1 text-xs md:text-sm cursor-pointer">
                            <Layers className="h-3.5 w-3.5 text-slate-500" />
                            <span>Tous ({receptionsEnAttenteList.length + receptionsConfirmeList.length})</span>
                        </TabsTrigger>
                        <TabsTrigger value="en attente" className="flex items-center gap-1.5 px-3 py-1 text-xs md:text-sm cursor-pointer">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                            </span>
                            <span>En attente ({receptionsEnAttenteList.length})</span>
                        </TabsTrigger>
                        <TabsTrigger value="confirmé" className="flex items-center gap-1.5 px-3 py-1 text-xs md:text-sm cursor-pointer">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                            <span>Confirmé ({receptionsConfirmeList.length})</span>
                        </TabsTrigger>
                    </TabsList>
                </Tabs>

                <div className="w-full overflow-x-auto mt-1.5">
                    <div className="relative mb-2 ml-2">
                        <Search className="h-4 w-4 absolute inset-y-0 my-auto left-2.5 " />
                        <input
                            placeholder="Rechercher..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9 h-9 text-sm flex-1 shadow-none w-[300px] lg:w-[350px] rounded-lg bg-background max-w-sm border-none focus-visible:ring-0"
                        />
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-4">Actions</TableHead>
                                <TableHead>Société</TableHead>
                                <TableHead>Usine</TableHead>
                                <TableHead>Date Transfert</TableHead>
                                <TableHead>Date Réception</TableHead>
                                <TableHead className="text-right">Poids Net (kg)</TableHead>
                                <TableHead className="text-center">Statut</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRowsSkeleton columns={6} rows={5} />
                            ) : filteredReceptions.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-8 text-slate-500 dark:text-slate-400 font-medium">
                                        Aucun lot trouvé avec ce statut.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredReceptions.map((lot, index = 0) => (
                                    <TableRow className="odd:bg-muted/50" key={index + 1}>
                                        <TableCell className="pl-4 font-medium">
                                            <div className="flex items-center gap-2">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align='start'>
                                                        {lot.status === "en attente" ? (

                                                            <Link href={`/odeca-production/usine/reception/confirmation/?id=${lot.id}&societe=${encodeURIComponent(lot.societe)}&sdls=${encodeURIComponent(lot.sdls)}&poidsNet=${lot.poidsNet}&date=${lot.dateReception}`}>
                                                                <DropdownMenuItem className="cursor-pointer">Confirmer</DropdownMenuItem>
                                                            </Link>
                                                        ) : (
                                                            // <Link href={`/odeca-production/usine/usinage/?receptionId=${lot.id}`}>
                                                            //     <Button size="sm" variant="default" className="w-full gap-1 cursor-pointer">
                                                            //         <Settings className="h-3 w-3" /> Usiner
                                                            //     </Button>
                                                            // </Link>
                                                            <></>

                                                        )}
                                                        {lot.status === "en attente" ? (
                                                            <DropdownMenuItem className="cursor-pointer text-red-600 dark:text-red-400" onClick={() => handleRejeter(lot)}>Rejeter</DropdownMenuItem>
                                                        ) : (
                                                            <DropdownMenuItem className="cursor-pointer text-red-600 dark:text-red-400" onClick={() => handleModifier(lot)}>Modifier</DropdownMenuItem>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-semibold"><div className="flex flex-col gap-1">
                                            <span className="font-medium text-slate-800 dark:text-slate-200">
                                                {lot.societe}
                                            </span>
                                            <div className="flex flex-wrap gap-1">

                                                <span
                                                    key={lot.id}
                                                    className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded"
                                                >
                                                    {lot.sdls || "-"}
                                                </span>

                                            </div>
                                        </div></TableCell>
                                        <TableCell className="font-semibold">
                                            <div className="flex flex-col gap-1">
                                                <span className="font-medium text-slate-800 dark:text-slate-200">
                                                    {lot.usine || "-"}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>{lot.dateTransfert}</TableCell>
                                        <TableCell>{lot.dateReception}</TableCell>
                                        <TableCell className="text-right font-semibold flex flex-col">
                                            {lot.poidsNet.toLocaleString("fr-FR", { minimumFractionDigits: 2 })}
                                            <span className='font-normal italic text-xs text-slate-600 dark:text-slate-400'>≈ {lot.poidsNet ? (lot.poidsNet / 1000).toLocaleString("fr-FR", { minimumFractionDigits: 2 }) + " T" : ""}</span>
                                        </TableCell>
                                        <TableCell className="text-center lowercase">
                                            {lot.status === "confirmé" ? (
                                                <div className='gap-2 flex items-center justify-center'>
                                                    <Badge variant="default" className="gap-1 bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400">
                                                        <CheckCircle2 size={24} />
                                                    </Badge>
                                                    <span>Confirmé</span>
                                                </div>

                                            ) : (
                                                <div className='gap-2 flex items-center justify-center'>
                                                    <Badge variant="secondary" className="gap-1 bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400">
                                                        <Clock size={24} />
                                                    </Badge>
                                                    <span>En attente</span>
                                                </div>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                )))}
                        </TableBody>
                    </Table>
                </div>

                {/* <Pagination className="mt-4">
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious href="#" />
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationLink href="#">1</PaginationLink>
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationLink href="#" isActive>
                                    2
                                </PaginationLink>
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationLink href="#">3</PaginationLink>
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationEllipsis />
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationNext href="#" />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination> */}

                <PaginationContent
                    datapaginationlimit={() => { }}
                    currentPage={currentPage}
                    totalPages={Math.ceil(totalCount / limit)}
                    onPageChange={onPageChange}
                    pointer={pointer}
                    totalCount={totalCount}
                    onLimitChange={onLimitChange}
                    limit={limit}
                />
            </div>
            <ModificationForm show={showDetailModal} onShowChange={setShowDetailModal} detailData={detailData} />
        </div>

    );
}

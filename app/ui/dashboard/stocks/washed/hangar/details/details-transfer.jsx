"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  XCircle,
} from "lucide-react";
import ViewImageDialog from "@/components/ui/view-image-dialog";
import { fetchData } from "@/app/_utils/api";

const formatDateTime = (value) => {
  if (!value || value === "-") return "-";
  if (isNaN(Date.parse(value))) return value;
  return new Date(value).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const renderStatusBadge = (status) => {
  const s = String(status || "").toUpperCase();
  if (
    status === true ||
    s === "CONFIRMEE" ||
    s === "CONFIRME" ||
    s === "CONFIRMED"
  ) {
    return (
      <Badge variant="secondary" className="gap-1">
        <CheckCircle2 className="h-3 w-3" />
        Confirmé
      </Badge>
    );
  }
  if (s === "REJETEE" || s === "REJETE" || s === "REJECTED") {
    return (
      <Badge variant="destructive" className="gap-1">
        <XCircle className="h-3 w-3" />
        Rejeté
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="gap-1">
      <Clock className="h-3 w-3" />
      En attente
    </Badge>
  );
};

export default function DetailsTransfer({
  transfer = null,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen : setInternalOpen;

  const [details, setDetails] = useState(null);
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchDetails = async () => {
      if (!open || !transfer?.id) return;
      setLoading(true);
      try {
        const response = await fetchData(
          "get",
          `cafe/transfert_sdl_usine/${transfer.id}/get_transfert_details_sdl_to_usine_deparchage/`
        );
        if (!active) return;
        const results = Array.isArray(response?.results) ? response.results : [];
        setGrades(results);
        setDetails(results[0]?.transfer || null);
      } catch (error) {
        if (!active) return;
        console.error("Error fetching hangar transfer details:", error);
        setGrades([]);
        setDetails(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDetails();
    return () => {
      active = false;
    };
  }, [open, transfer?.id]);

  const id = transfer?.id;
  const transferCode =
    details?.transfer_code ||
    transfer?.transfer_code ||
    transfer?.code ||
    (id ? `#${id}` : "-");

  const hangarSource =
    details?.sdl?.sdl_nom ||
    transfer?.to_depulpeur_name ||
    transfer?.sdl?.sdl_nom ||
    "-";

  const udpDestination =
    details?.usine_deparchage?.usine_name ||
    transfer?.usine ||
    transfer?.usine_deparchage?.usine_name ||
    "-";

  const societe =
    details?.sdl?.societe?.nom_societe ||
    transfer?.society ||
    transfer?.sdl?.societe?.nom_societe ||
    "-";

  const localite = transfer?.localite
    ? [transfer.localite.province, transfer.localite.commune]
        .filter(Boolean)
        .join(", ")
    : "-";

  const transferDate =
    details?.transfer_date || transfer?.date_transfert || transfer?.transfer_date || "-";
  const enregistrementDate =
    details?.enregitrement_date ||
    details?.created_at ||
    transfer?.date_enregistrement ||
    transfer?.enregitrement_date ||
    transfer?.created_at ||
    "-";
  const dateReception =
    details?.date_reception || transfer?.date_reception || "-";

  const chauffeur = [
    details?.chauffeur_nom || transfer?.chauffeur_nom,
    details?.chauffeur_prenom || transfer?.chauffeur_prenom,
  ]
    .filter((v) => v && v !== "-")
    .join(" ");
  const chauffeurTel =
    details?.chauffeur_telephone || transfer?.chauffeur_telephone || "";

  const accompagnateur = [
    details?.nom_accompagnateur || transfer?.nom_accompagnateur,
    details?.prenom_accompagnateur || transfer?.prenom_accompagnateur,
  ]
    .filter((v) => v && v !== "-")
    .join(" ");
  const accompagnateurTel =
    details?.phone_accompagnteur ||
    details?.phone_accompagnateur ||
    transfer?.phone_accompagnteur ||
    transfer?.phone_accompagnateur ||
    "";

  const plaqueCamion = details?.plaque_camion || transfer?.plaque_camion || "";

  const photoBordereau =
    details?.photo_bordereau ||
    transfer?.photo_fiche ||
    transfer?.photo_bordereau ||
    transfer?.fiche_photo ||
    null;

  const statusValue =
    details?.comfirmation_status ??
    details?.est_confirme ??
    details?.status ??
    transfer?.confirmation_status ??
    transfer?.comfirmation_status ??
    transfer?.est_confirme ??
    transfer?.status;

  const gradesTotal = grades.reduce(
    (sum, item) => sum + (Number(item?.quantite) || 0),
    0
  );
  const fallbackTotal =
    Number(transfer?.total_parche ?? transfer?.qte_total_tranferer ?? transfer?.quantite ?? 0) ||
    (Number(transfer?.imbunya || 0) + Number(transfer?.parche_washed || 0)) ||
    (Number(transfer?.quantite_cerise_a || 0) + Number(transfer?.quantite_cerise_b || 0));
  const totalQuantite = grades.length > 0 ? gradesTotal : fallbackTotal;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : !isControlled ? (
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-start gap-2 font-normal text-sm"
          >
            <span>Détails</span>
          </Button>
        </DialogTrigger>
      ) : null}

      <DialogContent className="sm:max-w-[760px] bg-sidebar p-0 overflow-y-auto max-h-[90vh] flex flex-col">
        <DialogHeader className="p-5 pb-3 border-b bg-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                Détails du Transfert (Hangar → UDP)
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Informations sur le transfert effectué depuis le Hangar vers l&apos;Usine de Déparchage
              </DialogDescription>
            </div>
            <div>{renderStatusBadge(statusValue)}</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-3 mt-3 border-t border-border/50 text-sm">
            <div className="col-span-1 sm:col-span-3 flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <span className="font-medium text-foreground">Code Transfert :</span>
                <span className="font-mono font-semibold bg-muted px-1.5 py-0.5 rounded text-foreground">
                  {transferCode}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <span className="font-medium text-foreground">Hangar Source :</span>
                <span className="truncate">{hangarSource}</span>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <span className="font-medium text-foreground">UDP Destination :</span>
                <span className="truncate">{udpDestination}</span>
              </div>
              {societe !== "-" && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="font-medium text-foreground">Société :</span>
                  <span className="truncate">{societe}</span>
                </div>
              )}
              {localite !== "-" && localite !== "" && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="font-medium text-foreground">Localité :</span>
                  <span className="truncate">{localite}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <span className="font-medium text-foreground">Date Transfert :</span>
                <span>{transferDate}</span>
              </div>
              {enregistrementDate !== "-" && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="font-medium text-foreground">Date d&apos;Enregistrement :</span>
                  <span>{formatDateTime(enregistrementDate)}</span>
                </div>
              )}
              {dateReception !== "-" && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="font-medium text-foreground">Date de Réception :</span>
                  <span>{formatDateTime(dateReception)}</span>
                </div>
              )}
              {chauffeur && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="font-medium text-foreground">Chauffeur :</span>
                  <span>
                    {chauffeur}
                    {chauffeurTel ? ` (${chauffeurTel})` : ""}
                  </span>
                </div>
              )}
              {accompagnateur && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="font-medium text-foreground">Accompagnateur :</span>
                  <span>
                    {accompagnateur}
                    {accompagnateurTel ? ` (${accompagnateurTel})` : ""}
                  </span>
                </div>
              )}
              {plaqueCamion && plaqueCamion !== "-" && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="font-medium text-foreground">Véhicule :</span>
                  <span className="font-semibold font-mono bg-muted px-1.5 py-0.5 rounded text-foreground">
                    {plaqueCamion}
                  </span>
                </div>
              )}
              {totalQuantite > 0 && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="font-medium text-foreground">Quantité Totale :</span>
                  <span className="font-bold text-primary text-sm">
                    {totalQuantite.toLocaleString("fr-FR", {
                      minimumFractionDigits: 2,
                    })}{" "}
                    kg
                  </span>
                </div>
              )}
            </div>

            <div>
              {photoBordereau && photoBordereau !== "null" && (
                <div className="p-3 flex items-center justify-between">
                  <div className="flex flex-col items-center gap-4">
                    <div>
                      <div className="text-xs font-semibold text-foreground">
                        Fiche de Transfert
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Cliquez sur l&apos;image pour l&apos;agrandir
                      </div>
                    </div>
                    <ViewImageDialog
                      imageUrl={photoBordereau}
                      alt="Fiche de transfert"
                      profile={false}
                      className="h-24 w-24 rounded-md border"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="custom-scrollbar flex-1">
          <div className="space-y-2.5 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
                <Layers className="h-4 w-4 text-primary" />
                <span>Détail des Lots Transférés</span>
              </div>
              {grades.length > 0 && (
                <span className="text-xs text-muted-foreground font-medium">
                  {grades.length} lot{grades.length > 1 ? "s" : ""}
                </span>
              )}
            </div>

            <div className="rounded-lg border bg-card overflow-hidden">
              {loading ? (
                <div className="flex items-center justify-center py-8 text-sm text-muted-foreground gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Chargement des détails...</span>
                </div>
              ) : grades.length > 0 ? (
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className="font-semibold text-xs">Grade</TableHead>
                      <TableHead className="font-semibold text-xs text-right">
                        Quantité (kg)
                      </TableHead>
                      <TableHead className="font-semibold text-xs">
                        Type de Café Parche
                      </TableHead>
                      <TableHead className="font-semibold text-xs text-center">
                        Date d&apos;enregistrement
                      </TableHead>
                      <TableHead className="font-semibold text-xs text-center">
                        Statut
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {grades.map((item) => (
                      <TableRow key={item.id} className="hover:bg-muted/30">
                        <TableCell className="font-semibold text-foreground text-sm">
                          <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-bold text-xs">
                            {item?.grade?.grade_name || "-"}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-bold text-foreground text-sm">
                          {Number(item?.quantite || 0).toLocaleString("fr-FR", {
                            minimumFractionDigits: 2,
                          })}{" "}
                          Kg
                        </TableCell>
                        <TableCell className="text-sm text-foreground">
                          <span className="font-medium">
                            {item?.cafe_parche_type || "-"}
                          </span>
                        </TableCell>
                        <TableCell className="text-center text-xs text-muted-foreground">
                          {item?.enregitrement_date
                            ? new Date(item.enregitrement_date).toLocaleDateString("fr-FR")
                            : "-"}
                        </TableCell>
                        <TableCell className="text-center">
                          {renderStatusBadge(item?.comfirmation_status)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Aucun détail de lot enregistré pour ce transfert.
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

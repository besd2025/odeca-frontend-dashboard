"use client";

import * as React from "react";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CheckCircle2, Clock, MoreHorizontal, TrashIcon } from "lucide-react";
import ViewImageDialog from "@/components/ui/view-image-dialog";
import PaginationControls from "@/components/ui/pagination-controls";
import DetailsTransfer from "./details-transfer";
import { UserContext } from "@/app/ui/context/User_Context";
import { toast } from "sonner";
import { fetchData } from "@/app/_utils/api";


export default function Transfers({ data, datapagination, onRefresh }) {
  const user = React.useContext(UserContext);
  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const handleDelete = async (id, name) => {
    console.log("id: ", id)
    const promise = new Promise(async (resolve, reject) => {
      try {
        const results = await fetchData("delete", `cafe/transfert_sdl_usine/${id}/`, {
          params: {},
          additionalHeaders: {},
        });
        if (results) {
          resolve({ name: name || `#${id}` });
        } else {
          reject(new Error("Erreur"));
        }
      } catch (error) {
        reject(error);
      }
    });

    toast.promise(promise, {
      loading: "Suppression...",
      success: (res) => {
        if (typeof onRefresh === "function") {
          onRefresh();
        }
        return `Le transfert de ${res.name} a été supprimé avec succès`;
      },
      error: "Erreur lors de la suppression",
    });

    try {
      await promise;
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="w-full">
      <div className="w-full border rounded-md overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Actions</TableHead>
              <TableHead>Société</TableHead>
              <TableHead>Hangar Source</TableHead>
              <TableHead>Usine (UDP)</TableHead>
              <TableHead>Fiche</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!data || data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-8 text-muted-foreground"
                >
                  Aucun transfert trouvé.
                </TableCell>
              </TableRow>
            ) : (
              data.map((product) => {
                const photo =
                  product.photo_fiche ||
                  product.fiche_photo ||
                  product.photo_bordereau ||
                  null;
                const isConfirmed =
                  product.est_confirme === true ||
                  product.status === true ||
                  product.status === "CONFIRME" ||
                  product.status === "CONFIRMEE" ||
                  product.comfirmation_status === "CONFIRMEE" ||
                  product.confirmation_status === "CONFIRMEE";

                return (
                  <TableRow key={product.id} className="odd:bg-muted/50">
                    <TableCell className="pl-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            className="h-8 w-8 p-0 cursor-pointer"
                          >
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          <DropdownMenuLabel className="text-muted-foreground font-normal">
                            Actions
                          </DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() =>
                              navigator.clipboard.writeText(`${product.id}`)

                            }
                          >
                            Copier trajet
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedTransfer(product);
                              setDetailsOpen(true);
                            }}
                            className="cursor-pointer font-medium"
                          >
                            Détails
                          </DropdownMenuItem>
                          {(user?.session?.category === "Admin" ||
                            user?.session?.category === "Superviseur") && (
                              <DropdownMenuItem
                                onClick={() =>
                                  handleDelete(
                                    product?.id,
                                    product?.to_depulpeur_name || product?.usine
                                  )
                                }
                                className="cursor-pointer gap-2 font-medium text-destructive"
                              >
                                <TrashIcon className="h-4 w-4" />
                                <span>Supprimer</span>
                              </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                    <TableCell>{product.society || "-"}</TableCell>
                    <TableCell className="font-medium">
                      {product.to_depulpeur_name || "-"}
                    </TableCell>
                    <TableCell>{product.usine || "-"}</TableCell>
                    <TableCell>
                      {photo ? (
                        <ViewImageDialog
                          imageUrl={photo}
                          alt="Photo fiche"
                          profile={false}
                        />
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {isConfirmed ? (
                        <Badge variant="secondary" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Confirmé
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1">
                          <Clock className="h-3 w-3" />
                          En attente
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{product.date_transfert || "-"}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {datapagination && (
        <PaginationControls
          className="mt-4"
          page={datapagination.currentPage}
          pageSize={datapagination.limit}
          totalItems={datapagination.totalCount}
          totalPages={datapagination.totalPages}
          onPageChange={datapagination.onPageChange}
          onPageSizeChange={datapagination.onLimitChange}
          hasNextPage={datapagination.currentPage < datapagination.totalPages}
          hasPreviousPage={datapagination.currentPage > 1}
        />
      )}

      <DetailsTransfer
        transfer={selectedTransfer}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />
    </div>
  );
}

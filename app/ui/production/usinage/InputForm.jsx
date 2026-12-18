import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Layers, Building2, Settings, CheckCircle2, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { fetchData } from "@/app/_utils/api";

import { Checkbox } from "@/components/ui/checkbox";

export default function InputForm({ onAddLot, id, code_societe, societe }) {
  const [open, setOpen] = useState(false);
  const [dateUsinage, setDateUsinage] = useState(new Date().toISOString().split("T")[0]);
  const [checkedGrades, setCheckedGrades] = useState({});
  const [checkedGradesSpec, setCheckedGradesSpec] = useState({});
  const [specified, setSpecified] = useState({});
  const [customValues, setCustomValues] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [apiGradesMap, setApiGradesMap] = useState({});
  const [allSDLs, setAllSDLs] = useState([]);
  const [selectedSDL, setSelectedSDL] = useState("");

  // Load confirmed receptions from API
  useEffect(() => {
    const loadData = async () => {
      try {

        const sdls_by_societe = await fetchData("get", `cafe/stationslavage/get_tous_sdl`, { params: { code_societe: code_societe } });

        setAllSDLs(Array.isArray(sdls_by_societe) ? sdls_by_societe : sdls_by_societe?.results || []);

      } catch (error) {
        console.error("Error fetching confirmed receptions:", error);
      }
    }

    if (open && code_societe) {
      setSelectedSDL("");
      setApiGradesMap({});
      setCheckedGrades({});
      setSpecified({});
      setCustomValues({});
      loadData();
    }
  }, [open, code_societe]);

  const OnSelectSDLsChange = async (value) => {
    const selected = allSDLs.find(
      (sdl) => String(sdl.sdl_nom) === value
    );
    const sdlId = selected?.id;
    const selectedSdlName = selected?.sdl_nom || value;
    setSelectedSDL(value);

    if (sdlId) {
      try {
        const pendingRes = await fetchData("get", `cafe/transfert_sdl_usine_detail_comfimation/get_transfert_comfirmed_par_societe_detail/`, { params: { code_societe: code_societe, sdl_id: sdlId } });

        const details = pendingRes?.transfert_details_comfirmation || pendingRes?.results || [];
        const newMap = {};
        details.forEach(item => {
          const itemSdlName = item?.transfert_detail?.transfer?.sdl?.sdl_nom || item?.sdl?.sdl_nom || selectedSdlName;
          const gradeName = item?.grade?.grade_name || item?.transfert_detail?.grade?.grade_name || item?.grade || "";
          const quantiteBrut = parseFloat(item?.quantite_confirme_brut || 0);
          const quantiteTare = parseFloat(item?.quantite_confirme_tare || 0);
          const quantite = quantiteBrut > 0 ? (quantiteBrut - quantiteTare) : parseFloat(item?.quantite || 0);
          const sacs = item?.nombre_sac || item?.sacs || 0;
          if (!newMap[itemSdlName]) newMap[itemSdlName] = [];
          newMap[itemSdlName].push({
            id: item.id,
            grade: gradeName,
            quantite: quantite.toString(),
            nombreDeSacs: sacs.toString(),
            detailId: item?.transfert_detail?.id || item.id
          });
        });

        setApiGradesMap((prev) => {
          const merged = { ...prev };
          if (!newMap[selectedSdlName] && !merged[selectedSdlName]) {
            merged[selectedSdlName] = [];
          }
          Object.entries(newMap).forEach(([sdlKey, grades]) => {
            const existingById = new Map((prev[sdlKey] || []).map((g) => [g.id, g]));
            merged[sdlKey] = grades.map((g) => {
              const existing = existingById.get(g.id);
              return existing?.isCustom ? existing : g;
            });
          });
          return merged;
        });

        // Conserver les sélections existantes des autres SDL et initialiser uniquement les nouveaux grades
        setCheckedGrades((prev) => {
          const next = { ...prev };
          Object.values(newMap).forEach((grades) => {
            grades.forEach((g) => {
              if (next[g.id] === undefined) {
                next[g.id] = false;
              }
            });
          });
          return next;
        });

      } catch (error) {
        console.error("Error fetching confirmed receptions:", error);
      }
    }
  }



  const handleCheckGrade = (key) => {
    setCheckedGrades((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const handleCheckGradeSpec = (grade) => {
    setSpecified((prev) => {
      const next = !prev[grade.id];
      if (next) {
        setCustomValues((cv) => ({
          ...cv,
          [grade.id]: cv[grade.id] || {
            quantite: grade.quantite,
            nombreDeSacs: grade.nombreDeSacs,
          },
        }));
      }
      return { ...prev, [grade.id]: next };
    });
  };

  const handleCustomValueChange = (id, field, value) => {
    setCustomValues((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || {}),
        [field]: value,
      },
    }));
  };

  const handleSaveSpec = (id) => {
    const edited = customValues[id];
    if (!edited) return;
    setApiGradesMap((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((sdl) => {
        updated[sdl] = updated[sdl].map((g) =>
          g.id === id
            ? {
              ...g,
              quantite: edited.quantite,
              nombreDeSacs: edited.nombreDeSacs,
              isCustom: true,
            }
            : g
        );
      });
      return updated;
    });
    setCheckedGrades((prev) => ({ ...prev, [id]: true }));
    setSpecified((prev) => ({ ...prev, [id]: false }));
  };

  const aggregateGrades = () => {
    const qty = {};
    const sacs = {};
    const checkedIds = [];
    Object.entries(apiGradesMap).forEach(([sdl, grades]) => {
      grades.forEach((g) => {
        if (checkedGrades[g.id]) {
          checkedIds.push(g.id);
          const gKey = g.grade;
          const q = parseFloat(g.quantite) || 0;
          const s = parseInt(g.nombreDeSacs) || 0;
          console.log("gKey: ", gKey);
          qty[gKey] = (qty[gKey] || 0) + q;
          sacs[gKey] = (sacs[gKey] || 0) + s;
        }
      });
    });
    return { qty, sacs, checkedIds };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    if (!societe) {
      toast.error("Veuillez sélectionner la société.");
      setLoading(false);
      return;
    }

    const chosenSDLs = allSDLs;
    const { qty, sacs, checkedIds } = aggregateGrades();

    const newLot = {
      societe,
      selectedSDLs: chosenSDLs,
      dateUsinage,
      usinageQuantities: qty,
      usinageSacs: sacs,
      checkedGradeIds: checkedIds,
      receptionId: null,
    };
    if (code_societe && checkedIds.length > 0) {

      const promise = new Promise(async (resolve, reject) => {
        try {
          const results = await fetchData(
            "post",
            `/cafe/usinages/selectionner_quantites_a_usiner/`,
            {
              params: {},
              additionalHeaders: {},
              body: {
                societe_code: code_societe,
                confirmation_ids: checkedIds,
                date_debut: dateUsinage,

              },
            },
          );

          if (results.status == 200 || results.status == 201) {
            resolve({ code_societe });
          } else {
            reject(new Error("Erreur"));
          }
        } catch (error) {
          reject(error);
        }
      });

      toast.promise(promise, {
        loading: "Enregistrement...",
        success: (data) => {
          setTimeout(() => setOpen(false), 500);
          return `Donnée enregistrée avec succès `;
        },
        error: "Donnée non enregistrée!!!",
      });

      try {
        await promise;
      } catch (error) {
        console.error(error);
        setError(error);
      } finally {
        setLoading(false);
      }
    }
    else {
      setLoading(false);
      toast.error("Aucune donnée selectionnée.");
    }
  }


  // if (onAddLot) onAddLot(newLot);
  // toast.success("Lot ajouté en usinage !");
  // setOpen(false);


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default">
          <Settings className="mr-2 h-4 w-4" /> Usiner
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-4xl md:max-w-2xl lg:max-w-[90vw] bg-sidebar border border-slate-200 dark:border-slate-800 shadow-xl overflow-y-auto max-h-[90vh]">
        <DialogTitle className="sr-only">Ajouter un Lot en Usinage</DialogTitle>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-6">
            <Card className="shadow-none dark:bg-slate-950 border-slate-200 dark:border-slate-800">
              <CardHeader>
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" /> Informations Générales (Entrée)
                </CardTitle>
                <CardDescription>Société et SDL</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-semibold text-slate-700 dark:text-slate-300">Société / Propriétaire</Label>
                    <Select value={societe} disabled>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Sélectionner une société" />
                      </SelectTrigger>
                      <SelectContent>

                        <SelectItem value={societe}>
                          {societe}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-slate-700 dark:text-slate-300">Date d'Usinage</Label>
                    <div className="relative">
                      <Input type="date" value={dateUsinage} onChange={(e) => setDateUsinage(e.target.value)} className="w-full pl-10" />
                      <Calendar className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex flex-wrap gap-2">
                    {allSDLs.map((sdl, index) => (
                      <div key={sdl?.id ?? index} className="bg-primary/10 border border-primary/20 dark:bg-primary/20 text-slate-800 dark:text-slate-200 px-3 py-1 rounded-full text-xs font-semibold">
                        {sdl?.sdl_nom}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 shadow-none dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Layers className="h-5 w-5 text-primary" /> Quantités Usinées par Grade
                  </CardTitle>
                  <CardDescription>Choisissez une SDL puis sélectionnez les grades à combiner</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label className="font-semibold text-slate-700 dark:text-slate-300">Sélectionner une SDL</Label>
                    <Select value={selectedSDL} onValueChange={OnSelectSDLsChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Choisir une SDL..." />
                      </SelectTrigger>
                      <SelectContent>
                        {allSDLs
                          .filter((sdl) => sdl?.id && sdl?.sdl_nom)
                          .map((sdl) => (
                            <SelectItem key={sdl?.id} value={sdl.sdl_nom}>
                              {sdl.sdl_nom}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedSDL ? (
                    <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                      <Table>
                        <TableCaption className="bg-slate-100 dark:bg-slate-900 p-2 text-left text-slate-700 dark:text-slate-300 w-max caption-top">
                          SDL sélectionnée : <span className="text-primary text-md font-semibold">{selectedSDL}</span>
                        </TableCaption>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[150px]">Grade</TableHead>
                            <TableHead>Quantité (Kg)</TableHead>
                            <TableHead>Nombre de Sacs</TableHead>
                            <TableHead>Sélectionner / Combiner (Tous qte)</TableHead>
                            <TableHead>Specifier</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(apiGradesMap[selectedSDL] || []).map((g) => (<React.Fragment key={g.id}>
                            <TableRow>
                              <TableCell className="font-medium">{g.grade}</TableCell>
                              <TableCell>{g.quantite || "-"} Kg</TableCell>
                              <TableCell>{g.nombreDeSacs || "-"} Sacs</TableCell>
                              <TableCell>
                                <Checkbox checked={!!checkedGrades[g.id]} onCheckedChange={() => handleCheckGrade(g.id)} />
                              </TableCell>
                              <TableCell>
                                <Checkbox checked={!!specified[g.id]} onCheckedChange={() => handleCheckGradeSpec(g)} />
                              </TableCell>
                            </TableRow>
                            {specified[g.id] && (
                              <TableRow>
                                <TableCell className="font-medium">{""}</TableCell>
                                <TableCell>
                                  <Input
                                    type="number"
                                    value={customValues[g.id]?.quantite ?? g.quantite}
                                    onChange={(e) => handleCustomValueChange(g.id, "quantite", e.target.value)}
                                  />
                                </TableCell>
                                <TableCell>
                                  <Input
                                    type="number"
                                    value={customValues[g.id]?.nombreDeSacs ?? g.nombreDeSacs}
                                    onChange={(e) => handleCustomValueChange(g.id, "nombreDeSacs", e.target.value)}
                                  />
                                </TableCell>
                                <TableCell>
                                  {""}
                                </TableCell>
                                <TableCell>
                                  <Button type="button" onClick={() => handleSaveSpec(g.id)}>
                                    Enregistrer
                                  </Button>
                                </TableCell>
                              </TableRow>
                            )}
                          </React.Fragment>
                          ))}

                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                      Aucune SDL disponible.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-1 shadow-none dark:bg-slate-950 border-slate-200 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-primary" /> Détails à Combiner
                    </CardTitle>
                    <CardDescription>SDL et grades sélectionnés</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 max-h-[380px] overflow-y-auto mt-2">
                    {(() => {
                      const selectedBySDL = Object.entries(apiGradesMap)
                        .map(([sdl, grades]) => ({
                          sdl,
                          items: grades.filter((g) => checkedGrades[g.id]),
                        }))
                        .filter((group) => group.items.length > 0);

                      if (selectedBySDL.length === 0) {
                        return (
                          <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
                            Aucune sélection pour le moment. Choisissez une SDL et cochez les grades à combiner.
                          </p>
                        );
                      }

                      const totalKg = selectedBySDL.reduce(
                        (sum, group) =>
                          sum + group.items.reduce((s, g) => s + (parseFloat(g.quantite) || 0), 0),
                        0
                      );
                      const totalSacs = selectedBySDL.reduce(
                        (sum, group) =>
                          sum + group.items.reduce((s, g) => s + (parseInt(g.nombreDeSacs) || 0), 0),
                        0
                      );

                      return (
                        <>
                          {selectedBySDL.map(({ sdl, items }) => (
                            <div key={sdl} className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-2">
                              <div className="font-semibold text-sm text-primary border-b border-slate-200 dark:border-slate-800 pb-1">
                                {sdl}
                              </div>
                              <div className="space-y-1.5">
                                {items.map((g) => (
                                  <div key={g.id} className="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-900 px-2 py-1.5 rounded">
                                    <div>
                                      <span className="font-medium">{g.grade}</span>
                                      <span className="text-slate-500 dark:text-slate-400 ml-2">
                                        {g.quantite || 0} Kg · {g.nombreDeSacs || 0} Sacs
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleCheckGrade(g.id)}
                                      className="text-slate-400 hover:text-red-500 ml-2"
                                      title="Retirer"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}

                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs font-semibold flex justify-between text-slate-700 dark:text-slate-300">
                            <span>Total combiné :</span>
                            <span>{totalKg.toFixed(2)} Kg · {totalSacs} Sacs</span>
                          </div>
                        </>
                      );
                    })()}
                  </CardContent>
                </div>
                <CardFooter className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
                  <Button type="submit" disabled={loading}> <Settings className="mr-2 h-4 w-4" /> Usiner</Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

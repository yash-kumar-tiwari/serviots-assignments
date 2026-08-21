"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { adminApi } from "@/lib/api/services";
import { getErrorMessage } from "@/lib/error-messages";
import { createSpaceSchema, updateSpaceSchema } from "@/schemas/space";
import { SpaceStatusBadge } from "@/components/shared/status-badge";
import { EmptyState, SkeletonTable } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, Building2 } from "lucide-react";
import { toast } from "sonner";
import { AmenitiesInput } from "@/components/admin/amenities-input";

export default function AdminSpacesPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editSpace, setEditSpace] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-spaces"],
    queryFn: () => adminApi.spaces.list(),
  });

  const spaces = data?.data?.data?.spaces || [];

  const createForm = useForm({
    resolver: zodResolver(createSpaceSchema),
    defaultValues: {
      name: "",
      type: undefined,
      capacity: 1,
      amenities: [],
      description: "",
      isActive: true,
    },
  });

  const editForm = useForm({
    resolver: zodResolver(updateSpaceSchema),
    defaultValues: {
      name: "",
      type: undefined,
      capacity: 1,
      amenities: [],
      description: "",
      isActive: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data) => adminApi.spaces.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-spaces"] });
      queryClient.invalidateQueries({ queryKey: ["spaces"] });
      toast.success("Space created successfully");
      setCreateOpen(false);
      createForm.reset();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => adminApi.spaces.update(id, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-spaces"] });
      queryClient.invalidateQueries({ queryKey: ["spaces"] });
      queryClient.invalidateQueries({ queryKey: ["space", variables.id] });
      toast.success("Space updated successfully");
      setEditSpace(null);
      editForm.reset();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (id) => adminApi.spaces.deactivate(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ["admin-spaces"] });
      queryClient.invalidateQueries({ queryKey: ["spaces"] });
      queryClient.invalidateQueries({ queryKey: ["space", id] });
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["bookings", "my"] });
      toast.success("Space deactivated successfully");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const handleCreateSubmit = (values) => {
    createMutation.mutate(values);
  };

  const handleEditSubmit = (values) => {
    if (!editSpace) return;
    updateMutation.mutate({ id: editSpace._id, data: values });
  };

  const openEdit = (space) => {
    setEditSpace(space);
    editForm.reset({
      name: space.name,
      type: space.type,
      capacity: space.capacity,
      amenities: space.amenities || [],
      description: space.description || "",
      isActive: space.isActive,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Spaces</h1>
          <p className="muted-text mt-1">Manage desks and meeting rooms across your campus.</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" data-icon="inline-start" />
              Add Space
            </Button>
          </DialogTrigger>
          <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-lg">
            <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
              <DialogTitle className="normal-case tracking-normal">Create Space</DialogTitle>
              <DialogDescription>
                Add a new co-working space to the system.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={createForm.handleSubmit(handleCreateSubmit)}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
                <div className="space-y-2">
                  <Label htmlFor="create-name">Name</Label>
                  <Input
                    id="create-name"
                    {...createForm.register("name")}
                    placeholder="e.g. Meeting Room A"
                  />
                  {createForm.formState.errors.name && (
                    <p className="text-xs text-destructive">
                      {createForm.formState.errors.name.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={createForm.watch("type")}
                    onValueChange={(val) => createForm.setValue("type", val)}
                  >
                    <SelectTrigger className="h-11 w-full">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="desk">Desk</SelectItem>
                      <SelectItem value="meeting_room">Meeting Room</SelectItem>
                    </SelectContent>
                  </Select>
                  {createForm.formState.errors.type && (
                    <p className="text-xs text-destructive">
                      {createForm.formState.errors.type.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-capacity">Capacity</Label>
                  <Input
                    id="create-capacity"
                    type="number"
                    min={1}
                    className="h-11"
                    {...createForm.register("capacity", { valueAsNumber: true })}
                  />
                  {createForm.formState.errors.capacity && (
                    <p className="text-xs text-destructive">
                      {createForm.formState.errors.capacity.message}
                    </p>
                  )}
                </div>
                <AmenitiesInput
                  id="create-amenities"
                  value={createForm.watch("amenities") || []}
                  onChange={(amenities) =>
                    createForm.setValue("amenities", amenities, { shouldDirty: true })
                  }
                />
                <div className="space-y-2">
                  <Label htmlFor="create-description">Description</Label>
                  <Input
                    id="create-description"
                    {...createForm.register("description")}
                    placeholder="Optional description"
                  />
                </div>
              </div>
              <DialogFooter className="border-t border-border px-4 py-3 sm:px-6">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="h-11" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <SkeletonTable rows={5} cols={5} />
      ) : spaces.length === 0 ? (
        <EmptyState
          title="No spaces yet"
          description="Create your first co-working space to get started."
          icon={Building2}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-none border border-border md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[120px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {spaces.map((space) => (
                <TableRow key={space._id}>
                  <TableCell className="font-medium">{space.name}</TableCell>
                  <TableCell className="capitalize">
                    {space.type === "meeting_room"
                      ? "Meeting Room"
                      : "Desk"}
                  </TableCell>
                  <TableCell>{space.capacity}</TableCell>
                  <TableCell>
                    <SpaceStatusBadge isActive={space.isActive} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => openEdit(space)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon-xs">
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="rounded-none">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="normal-case tracking-normal">
                              Deactivate Space
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to deactivate &quot;{space.name}&quot;?
                              This will make the space unavailable for new bookings.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              variant="destructive"
                              onClick={() =>
                                deactivateMutation.mutate(space._id)
                              }
                            >
                              Deactivate
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

          <div className="grid gap-3 md:hidden">
            {spaces.map((space) => (
              <article key={space._id} className="surface-elevated space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-semibold tracking-tight">{space.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {space.type === "meeting_room" ? "Meeting room" : "Desk"} · Cap{" "}
                      {space.capacity}
                    </p>
                  </div>
                  <SpaceStatusBadge isActive={space.isActive} />
                </div>
                <div className="flex flex-col gap-2">
                  <Button
                    variant="outline"
                    className="h-11 w-full"
                    onClick={() => openEdit(space)}
                  >
                    <Pencil className="size-4" data-icon="inline-start" />
                    Edit
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" className="h-11 w-full text-destructive">
                        <Trash2 className="size-4" data-icon="inline-start" />
                        Deactivate
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="rounded-none">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="normal-case tracking-normal">
                          Deactivate Space
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Deactivate &quot;{space.name}&quot;? It will be unavailable for new
                          bookings.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          className="h-11"
                          variant="destructive"
                          onClick={() => deactivateMutation.mutate(space._id)}
                        >
                          Deactivate
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <Dialog
        open={!!editSpace}
        onOpenChange={(open) => {
          if (!open) {
            setEditSpace(null);
            editForm.reset();
          }
        }}
      >
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-lg">
          <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
            <DialogTitle className="normal-case tracking-normal">Edit Space</DialogTitle>
            <DialogDescription>Update the space details.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={editForm.handleSubmit(handleEditSubmit)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input id="edit-name" {...editForm.register("name")} />
                {editForm.formState.errors.name && (
                  <p className="text-xs text-destructive">
                    {editForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select
                  value={editForm.watch("type")}
                  onValueChange={(val) => editForm.setValue("type", val)}
                >
                  <SelectTrigger className="h-11 w-full">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desk">Desk</SelectItem>
                    <SelectItem value="meeting_room">Meeting Room</SelectItem>
                  </SelectContent>
                </Select>
                {editForm.formState.errors.type && (
                  <p className="text-xs text-destructive">
                    {editForm.formState.errors.type.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-capacity">Capacity</Label>
                <Input
                  id="edit-capacity"
                  type="number"
                  min={1}
                  className="h-11"
                  {...editForm.register("capacity", { valueAsNumber: true })}
                />
                {editForm.formState.errors.capacity && (
                  <p className="text-xs text-destructive">
                    {editForm.formState.errors.capacity.message}
                  </p>
                )}
              </div>
              <AmenitiesInput
                id="edit-amenities"
                value={editForm.watch("amenities") || []}
                onChange={(amenities) =>
                  editForm.setValue("amenities", amenities, { shouldDirty: true })
                }
              />
              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Input id="edit-description" {...editForm.register("description")} />
              </div>
            </div>
            <DialogFooter className="border-t border-border px-4 py-3 sm:px-6">
              <Button
                type="button"
                variant="outline"
                className="h-11"
                onClick={() => {
                  setEditSpace(null);
                  editForm.reset();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" className="h-11" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

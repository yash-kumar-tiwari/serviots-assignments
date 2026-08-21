"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { adminApi, spacesApi } from "@/lib/api/services";
import { getErrorMessage } from "@/lib/error-messages";
import { createMaintenanceSchema } from "@/schemas/maintenance";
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
import { SkeletonTable, EmptyState } from "@/components/shared/empty-state";
import { Plus, Pencil, Trash2, Wrench } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

function formatDatetimeLocal(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export default function AdminMaintenancePage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-maintenance"],
    queryFn: () => adminApi.maintenance.list(),
  });

  const { data: spacesData } = useQuery({
    queryKey: ["admin-spaces"],
    queryFn: () => adminApi.spaces.list(),
  });

  const maintenanceItems = data?.data?.data?.maintenanceWindows || [];
  const spaces = spacesData?.data?.data?.spaces || [];

  const createForm = useForm({
    resolver: zodResolver(createMaintenanceSchema),
    defaultValues: {
      space: "",
      startAt: undefined,
      endAt: undefined,
      reason: "",
    },
  });

  const editForm = useForm({
    resolver: zodResolver(createMaintenanceSchema),
    defaultValues: {
      space: "",
      startAt: undefined,
      endAt: undefined,
      reason: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data) => adminApi.maintenance.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      toast.success("Maintenance window created");
      setCreateOpen(false);
      createForm.reset();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => adminApi.maintenance.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      toast.success("Maintenance window updated");
      setEditItem(null);
      editForm.reset();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminApi.maintenance.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      toast.success("Maintenance window deleted");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const handleCreateSubmit = (values) => {
    createMutation.mutate(values);
  };

  const handleEditSubmit = (values) => {
    if (!editItem) return;
    updateMutation.mutate({ id: editItem._id, data: values });
  };

  const openEdit = (item) => {
    setEditItem(item);
    editForm.reset({
      space: item.space?._id || item.space,
      startAt: item.startAt ? new Date(item.startAt) : undefined,
      endAt: item.endAt ? new Date(item.endAt) : undefined,
      reason: item.reason || "",
    });
  };

  const renderForm = (form, onSubmit, isEdit = false) => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label>Space</Label>
        <Select
          value={form.watch("space")}
          onValueChange={(val) => form.setValue("space", val)}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select space" />
          </SelectTrigger>
          <SelectContent>
            {spaces.map((s) => (
              <SelectItem key={s._id} value={s._id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {form.formState.errors.space && (
          <p className="text-xs text-destructive">
            {form.formState.errors.space.message}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label>Start Date &amp; Time</Label>
        <Input
          type="datetime-local"
          className="w-full"
          value={
            form.watch("startAt")
              ? formatDatetimeLocal(form.watch("startAt"))
              : ""
          }
          onChange={(e) => {
            form.setValue("startAt", e.target.value ? new Date(e.target.value) : undefined);
          }}
        />
        {form.formState.errors.startAt && (
          <p className="text-xs text-destructive">
            {form.formState.errors.startAt.message}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label>End Date &amp; Time</Label>
        <Input
          type="datetime-local"
          className="w-full"
          value={
            form.watch("endAt")
              ? formatDatetimeLocal(form.watch("endAt"))
              : ""
          }
          onChange={(e) => {
            form.setValue("endAt", e.target.value ? new Date(e.target.value) : undefined);
          }}
        />
        {form.formState.errors.endAt && (
          <p className="text-xs text-destructive">
            {form.formState.errors.endAt.message}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label>Reason</Label>
        <Input
          {...form.register("reason")}
          placeholder="Optional reason for maintenance"
        />
      </div>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (isEdit) {
              setEditItem(null);
              editForm.reset();
            } else {
              setCreateOpen(false);
              createForm.reset();
            }
          }}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isEdit ? updateMutation.isPending : createMutation.isPending}>
          {isEdit
            ? updateMutation.isPending
              ? "Saving..."
              : "Save Changes"
            : createMutation.isPending
              ? "Creating..."
              : "Create"}
        </Button>
      </DialogFooter>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Maintenance</h1>
          <p className="muted-text mt-1">
            Schedule windows that block booking availability.
          </p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" data-icon="inline-start" />
              Block time
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Maintenance Window</DialogTitle>
              <DialogDescription>
                Block out time for space maintenance.
              </DialogDescription>
            </DialogHeader>
            {renderForm(createForm, handleCreateSubmit)}
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <SkeletonTable rows={5} cols={6} />
      ) : maintenanceItems.length === 0 ? (
        <EmptyState
          title="No maintenance windows"
          description="Schedule your first maintenance window to block out time."
          icon={Wrench}
        />
      ) : (
        <div className="overflow-x-auto rounded-none border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Space</TableHead>
                <TableHead>Start</TableHead>
                <TableHead>End</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead className="w-[120px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {maintenanceItems.map((item) => (
                <TableRow key={item._id}>
                  <TableCell className="font-medium">
                    {item.space?.name || "—"}
                  </TableCell>
                  <TableCell>
                    {item.startAt
                      ? format(new Date(item.startAt), "MMM d, yyyy HH:mm")
                      : "—"}
                  </TableCell>
                  <TableCell>
                    {item.endAt
                      ? format(new Date(item.endAt), "MMM d, yyyy HH:mm")
                      : "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-[200px] truncate">
                    {item.reason || "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => openEdit(item)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon-xs">
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Maintenance Window</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete this maintenance window?
                              This cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              variant="destructive"
                              onClick={() => deleteMutation.mutate(item._id)}
                            >
                              Delete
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
      )}

      <Dialog
        open={!!editItem}
        onOpenChange={(open) => {
          if (!open) {
            setEditItem(null);
            editForm.reset();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Maintenance Window</DialogTitle>
            <DialogDescription>
              Update the maintenance schedule.
            </DialogDescription>
          </DialogHeader>
          {renderForm(editForm, handleEditSubmit, true)}
        </DialogContent>
      </Dialog>
    </div>
  );
}

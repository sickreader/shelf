import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { 
  ArrowLeft, 
  Plus, 
  Edit, 
  Trash2, 
  Loader2, 
  Tag,
  GripVertical,
  Save,
  X,
  Feather
} from "lucide-react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

const colorOptions = [
  { name: "핑크", class: "bg-pink-100 text-pink-700 border-pink-300" },
  { name: "블루", class: "bg-blue-100 text-blue-700 border-blue-300" },
  { name: "퍼플", class: "bg-purple-100 text-purple-700 border-purple-300" },
  { name: "오렌지", class: "bg-orange-100 text-orange-700 border-orange-300" },
  { name: "틸", class: "bg-teal-100 text-teal-700 border-teal-300" },
  { name: "그린", class: "bg-green-100 text-green-700 border-green-300" },
  { name: "레드", class: "bg-red-100 text-red-700 border-red-300" },
  { name: "옐로우", class: "bg-yellow-100 text-yellow-700 border-yellow-300" },
  { name: "인디고", class: "bg-indigo-100 text-indigo-700 border-indigo-300" },
];

export default function AdminCategories() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [newCategory, setNewCategory] = useState({ name: "", color_class: colorOptions[0].class, is_active: true });
  const [editingCategory, setEditingCategory] = useState(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await base44.auth.me();
        if (user.role !== "admin") {
          navigate(createPageUrl("Home"));
          return;
        }
        setCurrentUser(user);
      } catch (error) {
        base44.auth.redirectToLogin(window.location.pathname);
      }
    };
    checkAuth();
  }, [navigate]);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => base44.entities.Category.list("order", 100),
    enabled: !!currentUser,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Category.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(["categories"]);
      setNewCategory({ name: "", color_class: colorOptions[0].class, is_active: true });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Category.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["categories"]);
      setEditingId(null);
      setEditingCategory(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Category.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["categories"]);
    },
  });

  const handleCreate = () => {
    if (!newCategory.name.trim()) {
      alert("카테고리 이름을 입력해주세요.");
      return;
    }
    createMutation.mutate({
      ...newCategory,
      order: categories.length,
    });
  };

  const handleUpdate = () => {
    if (!editingCategory.name.trim()) {
      alert("카테고리 이름을 입력해주세요.");
      return;
    }
    updateMutation.mutate({
      id: editingId,
      data: editingCategory,
    });
  };

  const handleDelete = (id) => {
    if (confirm("이 카테고리를 삭제하시겠습니까? (관련 게시글은 삭제되지 않습니다)")) {
      deleteMutation.mutate(id);
    }
  };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const items = Array.from(categories);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    // Update order for all items
    for (let i = 0; i < items.length; i++) {
      await base44.entities.Category.update(items[i].id, { order: i });
    }
    queryClient.invalidateQueries(["categories"]);
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8" style={{ backgroundColor: '#F9F7F5' }}>
      <div className="max-w-4xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate(createPageUrl("Admin"))}
          className="mb-6"
          style={{ color: '#7A7070' }}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          대시보드로
        </Button>

        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg" style={{ background: 'linear-gradient(135deg, #6E9C83 0%, #8ab09a 100%)' }}>
              <Feather className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold" style={{ color: '#2B2B2B' }}>카테고리 관리</h1>
              <p style={{ color: '#7A7070' }}>카테고리를 추가, 수정, 삭제하고 순서를 변경할 수 있습니다</p>
            </div>
          </div>
        </div>

        {/* Add New Category */}
        <Card className="border shadow-sm mb-6" style={{ borderColor: '#6E9C83', backgroundColor: 'white' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{ color: '#2B2B2B' }}>
              <Plus className="w-5 h-5" />
              새 카테고리 추가
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label style={{ color: '#2B2B2B' }}>카테고리 이름</Label>
              <Input
                value={newCategory.name}
                onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                placeholder="예: 일상, 개발, 여행..."
                style={{ borderColor: '#CFC7C3' }}
              />
            </div>

            <div className="space-y-2">
              <Label style={{ color: '#2B2B2B' }}>색상 선택</Label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {colorOptions.map((color) => (
                  <button
                    key={color.class}
                    onClick={() => setNewCategory({ ...newCategory, color_class: color.class })}
                    className={`${color.class} border px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      newCategory.color_class === color.class
                        ? "ring-2 ring-offset-2"
                        : ""
                    }`}
                    style={newCategory.color_class === color.class ? { ringColor: '#6E9C83' } : {}}
                  >
                    {color.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={newCategory.is_active}
                onCheckedChange={(checked) => setNewCategory({ ...newCategory, is_active: checked })}
              />
              <Label style={{ color: '#2B2B2B' }}>활성화</Label>
            </div>

            <Button
              onClick={handleCreate}
              disabled={createMutation.isPending}
              className="w-full text-white"
              style={{ backgroundColor: '#6E9C83' }}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  추가 중...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  카테고리 추가
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Categories List */}
        <Card className="border shadow-sm" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
          <CardHeader>
            <CardTitle style={{ color: '#2B2B2B' }}>카테고리 목록</CardTitle>
            <p className="text-sm" style={{ color: '#7A7070' }}>드래그하여 순서를 변경할 수 있습니다</p>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin" style={{ color: '#6E9C83' }} />
              </div>
            ) : categories.length === 0 ? (
              <p className="text-center py-8" style={{ color: '#7A7070' }}>카테고리가 없습니다</p>
            ) : (
              <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="categories">
                  {(provided) => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
                      {categories.map((category, index) => (
                        <Draggable key={category.id} draggableId={category.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className="border rounded-lg p-4 transition-all"
                              style={{
                                ...provided.draggableProps.style,
                                borderColor: snapshot.isDragging ? '#6E9C83' : '#CFC7C3',
                                backgroundColor: 'white',
                                boxShadow: snapshot.isDragging ? '0 4px 12px rgba(110, 156, 131, 0.2)' : 'none'
                              }}
                            >
                              {editingId === category.id ? (
                                <div className="space-y-3">
                                  <Input
                                    value={editingCategory.name}
                                    onChange={(e) =>
                                      setEditingCategory({ ...editingCategory, name: e.target.value })
                                    }
                                    style={{ borderColor: '#CFC7C3' }}
                                  />
                                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                                    {colorOptions.map((color) => (
                                      <button
                                        key={color.class}
                                        onClick={() =>
                                          setEditingCategory({ ...editingCategory, color_class: color.class })
                                        }
                                        className={`${color.class} border px-3 py-2 rounded-lg text-xs font-medium ${
                                          editingCategory.color_class === color.class
                                            ? "ring-2"
                                            : ""
                                        }`}
                                        style={editingCategory.color_class === color.class ? { ringColor: '#6E9C83' } : {}}
                                      >
                                        {color.name}
                                      </button>
                                    ))}
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        checked={editingCategory.is_active}
                                        onCheckedChange={(checked) =>
                                          setEditingCategory({ ...editingCategory, is_active: checked })
                                        }
                                      />
                                      <Label style={{ color: '#2B2B2B' }}>활성화</Label>
                                    </div>
                                    <div className="flex gap-2">
                                      <Button 
                                        size="sm" 
                                        onClick={handleUpdate} 
                                        disabled={updateMutation.isPending}
                                        className="text-white"
                                        style={{ backgroundColor: '#6E9C83' }}
                                      >
                                        <Save className="w-4 h-4 mr-1" />
                                        저장
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                          setEditingId(null);
                                          setEditingCategory(null);
                                        }}
                                        style={{ borderColor: '#CFC7C3', color: '#7A7070' }}
                                      >
                                        <X className="w-4 h-4 mr-1" />
                                        취소
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3 flex-1">
                                    <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing">
                                      <GripVertical className="w-5 h-5" style={{ color: '#7A7070' }} />
                                    </div>
                                    <div
                                      className={`${category.color_class} border px-4 py-2 rounded-lg font-medium`}
                                    >
                                      {category.name}
                                    </div>
                                    {!category.is_active && (
                                      <span className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: '#EFEAE6', color: '#7A7070' }}>
                                        비활성
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setEditingId(category.id);
                                        setEditingCategory({ ...category });
                                      }}
                                      style={{ borderColor: '#6E9C83', color: '#6E9C83' }}
                                    >
                                      <Edit className="w-4 h-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleDelete(category.id)}
                                      disabled={deleteMutation.isPending}
                                      className="border-red-300 text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
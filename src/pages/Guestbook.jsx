import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { MessageSquare, Trash2, Loader2, User, Lock } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

export default function Guestbook() {
  const [message, setMessage] = useState("");
  const [anonymousName, setAnonymousName] = useState("");
  const [isSecret, setIsSecret] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [page, setPage] = useState(1);
  const [allEntries, setAllEntries] = useState([]);
  const pageSize = 10;
  const queryClient = useQueryClient();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await base44.auth.me();
        setCurrentUser(user);
      } catch (error) {
        setCurrentUser(null);
      }
    };
    fetchUser();
  }, []);

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["guestbookEntries", page],
    queryFn: async () => {
      return await base44.entities.GuestbookEntry.list("-created_date", page * pageSize);
    }
  });

  useEffect(() => {
    if (entries.length > 0) {
      setAllEntries(entries);
    }
  }, [entries]);

  const createEntryMutation = useMutation({
    mutationFn: async (entryData) => {
      return await base44.entities.GuestbookEntry.create(entryData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["guestbookEntries"]);
      setMessage("");
      setAnonymousName("");
      setIsSecret(false);
      setPage(1);
      setAllEntries([]);
    }
  });

  const deleteEntryMutation = useMutation({
    mutationFn: async (entryId) => {
      return await base44.entities.GuestbookEntry.delete(entryId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["guestbookEntries"]);
    }
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!message.trim()) {
      alert("메시지를 입력해주세요.");
      return;
    }

    if (isSecret && !currentUser) {
      alert("비밀 메시지는 로그인이 필요합니다.");
      base44.auth.redirectToLogin();
      return;
    }

    if (!currentUser && !anonymousName.trim()) {
      alert("이름을 입력해주세요.");
      return;
    }

    const authorName = currentUser ?
    currentUser.display_name || currentUser.full_name :
    anonymousName.trim();

    createEntryMutation.mutate({
      message: message.trim(),
      author_name: authorName,
      author_email: currentUser ? currentUser.email : "",
      is_secret: isSecret
    });
  };

  const handleDelete = (entryId) => {
    if (confirm("정말 이 메시지를 삭제하시겠습니까?")) {
      deleteEntryMutation.mutate(entryId);
    }
  };

  const canViewEntry = (entry) => {
    if (!entry.is_secret) return true;
    if (!currentUser) return false;
    return currentUser.role === "admin" || entry.author_email === currentUser.email;
  };

  const canDeleteEntry = (entry) => {
    if (!currentUser) return false;
    return currentUser.role === "admin" || entry.author_email === currentUser.email;
  };

  const loadMore = () => {
    setPage((prev) => prev + 1);
  };

  const displayedEntries = allEntries.
  filter((entry) => canViewEntry(entry)).
  slice(0, page * pageSize);
  const totalVisibleEntries = allEntries.filter((entry) => canViewEntry(entry)).length;
  const hasMore = entries.length === page * pageSize;
  const isAdmin = currentUser?.role === "admin";

  return (
    <div className="min-h-screen py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8 sm:mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 shadow-lg" style={{ background: 'linear-gradient(135deg, #8B7BA8 0%, #a595bd 100%)' }}>
            <MessageSquare className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3" style={{ color: '#2B2B2B' }}>방명록

          </h1>
          <p className="text-base sm:text-lg" style={{ color: '#7A7070' }}>Guestbook. 오신 김에 남겨주시면 소중한 추억이 됩니다:)</p>
        </div>

        {/* Message Form */}
        <Card className="border shadow-sm mb-6 sm:mb-8" style={{ borderColor: '#8B7BA8', backgroundColor: 'white' }}>
          <CardContent className="pt-6 px-3 sm:px-6 pb-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {currentUser ?
              <div className="flex items-center gap-2 text-sm mb-2" style={{ color: '#7A7070' }}>
                  <User className="w-4 h-4" />
                  <span className="font-medium">{currentUser.display_name || currentUser.full_name}</span>
                </div> :

              <div className="space-y-2">
                  <Label htmlFor="anonymous-name" className="text-sm font-medium" style={{ color: '#2B2B2B' }}>
                    이름 (익명)
                  </Label>
                  <Input
                  id="anonymous-name"
                  value={anonymousName}
                  onChange={(e) => setAnonymousName(e.target.value)}
                  placeholder="이름을 입력하세요"
                  style={{ borderColor: '#CFC7C3' }} />

                </div>
              }

              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="응원의 메시지를 남겨주세요..."
                className="min-h-[120px] resize-none text-base"
                style={{ borderColor: '#CFC7C3' }} />


              <div className="flex items-center space-x-2">
                <Checkbox
                  id="secret-message"
                  checked={isSecret}
                  onCheckedChange={(checked) => {
                    if (checked && !currentUser) {
                      alert("비밀 메시지는 로그인이 필요합니다.");
                      base44.auth.redirectToLogin();
                      return;
                    }
                    setIsSecret(checked);
                  }} />

                <Label
                  htmlFor="secret-message"
                  className="text-sm font-medium leading-none cursor-pointer flex items-center gap-2"
                  style={{ color: '#2B2B2B' }}>

                  <Lock className="w-4 h-4" />
                  비밀 메시지 {!currentUser && "(로그인 필요)"}
                </Label>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={!message.trim() || createEntryMutation.isPending}
                  className="px-8 text-white"
                  style={{ backgroundColor: '#8B7BA8' }}>

                  {createEntryMutation.isPending ?
                  <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      작성 중...
                    </> :

                  <>
                      <MessageSquare className="w-4 h-4 mr-2" />
                      메시지 남기기
                    </>
                  }
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Entries List */}
        {isLoading && displayedEntries.length === 0 ?
        <div className="flex justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin" style={{ color: '#8B7BA8' }} />
          </div> :
        allEntries.length === 0 ?
        <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
            <CardContent className="py-20">
              <div className="text-center" style={{ color: '#7A7070' }}>
                <MessageSquare className="w-16 h-16 mx-auto mb-4" style={{ color: '#CFC7C3' }} />
                <p className="text-lg">아직 메시지가 없습니다. 첫 메시지를 남겨보세요!</p>
              </div>
            </CardContent>
          </Card> :
        displayedEntries.length === 0 ?
        <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
            <CardContent className="py-20">
              <div className="text-center" style={{ color: '#7A7070' }}>
                <Lock className="w-12 h-12 mx-auto mb-3" style={{ color: '#CFC7C3' }} />
                <p className="text-lg">비밀 메시지는 작성자와 관리자만 볼 수 있습니다.</p>
              </div>
            </CardContent>
          </Card> :

        <>
            <div className="space-y-3 sm:space-y-4">
              {displayedEntries.map((entry) =>
            <Card
              key={entry.id}
              className="border"
              style={{
                borderColor: entry.is_secret ? '#D9A4AD' : '#CFC7C3',
                backgroundColor: entry.is_secret ? '#fef8f9' : 'white'
              }}>

                  <CardHeader className="pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{
                      background: entry.is_secret ?
                      'linear-gradient(135deg, #D9A4AD 0%, #f0bdc7 100%)' :
                      'linear-gradient(135deg, #8B7BA8 0%, #a595bd 100%)'
                    }}>
                          {entry.is_secret ?
                      <Lock className="w-5 h-5 text-white" /> :

                      <User className="w-5 h-5 text-white" />
                      }
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold" style={{ color: '#2B2B2B' }}>{entry.author_name}</p>
                            {entry.is_secret &&
                        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full" style={{
                          backgroundColor: '#fef8f9',
                          color: '#D9A4AD',
                          border: '1px solid #D9A4AD'
                        }}>
                                <Lock className="w-3 h-3" />
                                비밀
                              </span>
                        }
                            {!entry.author_email &&
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{
                          backgroundColor: '#EFEAE6',
                          color: '#7A7070',
                          border: '1px solid #CFC7C3'
                        }}>
                                익명
                              </span>
                        }
                          </div>
                          <p className="text-xs" style={{ color: '#7A7070' }}>
                            {format(new Date(entry.created_date), "PPP p", { locale: ko })}
                          </p>
                        </div>
                      </div>
                      {(isAdmin || canDeleteEntry(entry)) &&
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(entry.id)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50">

                          <Trash2 className="w-4 h-4" />
                        </Button>
                  }
                    </div>
                  </CardHeader>
                  <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                    <p className="whitespace-pre-wrap text-base leading-relaxed" style={{ color: '#2B2B2B' }}>
                      {entry.message}
                    </p>
                  </CardContent>
                </Card>
            )}
            </div>

            {hasMore &&
          <div className="flex justify-center mt-6 sm:mt-8">
                <Button
              onClick={loadMore}
              disabled={isLoading}
              className="px-8 text-white"
              style={{ backgroundColor: '#8B7BA8' }}>

                  {isLoading ?
              <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      로딩 중...
                    </> :

              "더 보기"
              }
                </Button>
              </div>
          }
          </>
        }
      </div>
    </div>);

}
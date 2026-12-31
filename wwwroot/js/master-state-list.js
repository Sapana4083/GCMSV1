// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblState').DataTable({

                dom: 'lBfrtip',

                responsive: true,
                autoWidth: false,

                pageLength: 10,

                lengthMenu: [
                    [10, 25, 50, 100],
                    [10, 25, 50, 100]
                ],

                paging: true,
                searching: true,
                ordering: true,
                info: true,

                columnDefs: [{
                    responsivePriority: 1,
                    targets: 7
                },
                {
                    responsivePriority: 2,
                    targets: 0
                }
                ],

                buttons: [{
                    extend: 'print',
                    title: 'State Master'
                },
                {
                    extend: 'excelHtml5',
                    title: 'State Master'
                }
                ]
            });

        });
        $("#btnPrint").click(function() {

            window.print();

        });

        $("#btnExcel").click(function() {

            let table = document.getElementById("tblState");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;
            a.download = 'StateMaster.xls';

            a.click();

        });

        var stateModal = new bootstrap.Modal(
            document.getElementById('stateModal')
        );

        // ── Add State ─────────────────────────────────────────
        $("#btnAddState").click(function() {
            $("#StateMastId").val('');
            $("#StateName").val('');
            $("#StateNameHindi").val('');
            $("#StateCode").val('');
            $("#Capital").val('');
            $("#errStateName").text('');
            $("#errStateCode").text('');
            $("#errCapital").text('');
            $("#InActive").prop("checked", false);
            stateModal.show();
        });

        

        // ── Edit State ────────────────────────────────────────
        $(document).on("click", ".edit", function() {
            var id = $(this).data("id");
            
            $.ajax({
                url: '/Master/GetState',
                type: 'GET',
                data: {
                    id: id
                },
                success: function(data) {

                    console.log(data);

                    if (!data) {
                        GCMS.alert("No data returned from server");
                        return;
                    }

                    $("#StateMastId").val(data.stateMastId);
                    $("#StateName").val(data.stateName);
                    $("#StateNameHindi").val(data.stateNameHindi);
                    $("#StateCode").val(data.stateCode);
                    $("#Capital").val(data.capital);
                    $("#InActive").prop(
                        "checked",
                        data.inActive === "T"
                    );
                    $("#errStateName").text('');
                    $("#errStateCode").text('');
                    $("#errCapital").text('');
                    stateModal.show();
                }
            });
        });

        // ── Save State ────────────────────────────────────────
        $("#btnSave").click(function() {debugger
            
            var token = $('input[name="__RequestVerificationToken"]').val();
            console.log(token);
            let isValid = true;

            $("#errStateName").text('');
            $("#errStateCode").text('');
            $("#errCapital").text('');

            if ($("#StateName").val().trim() === "") {
                $("#errStateName").text("State Name is required");
                isValid = false;
            }

            if ($("#StateCode").val().trim() === "") {
                $("#errStateCode").text("State Code is required");
                isValid = false;
            }

            if ($("#Capital").val().trim() === "") {
                $("#errCapital").text("Capital is required");
                isValid = false;
            }

            if (!isValid)
                return;

            
            $.ajax({
                url: '/Master/SaveState',
                type: 'POST',
                headers: {
                    RequestVerificationToken: token
                },
                data: {
                    StateMastId: $("#StateMastId").val(),
                    StateName: $("#StateName").val(),
                    StateNameHindi: $("#StateNameHindi").val(),
                    StateCode: $("#StateCode").val(),
                    Capital: $("#Capital").val(),
                    InActive: $("#InActive").is(":checked") ? "T" : "F"
                },
              
                success: function(r) {
                    if (r.success) {
                        stateModal.hide();
                        location.reload();
                    } else {
                        GCMS.alert(r.message);
                    }
                },
                error: function() {
                    GCMS.alert("Save Failed");
                }
            });
        });

        // ── Delete State ──────────────────────────────────────
        $(document).on("click", ".delete", function() {
            var id = $(this).data("id");

            GCMS.confirm("Are you sure want to delete?", function() {
                $.ajax({
                    url: '/Master/DeleteState',
                    type: 'POST',
                    data: {
                        id: id
                    },
                    success: function(r) {
                        if (r.success) {
                            location.reload();
                        }
                    },
                    error: function() {
                        GCMS.alert("Delete Failed");
                    }
                });
            });
        });


    